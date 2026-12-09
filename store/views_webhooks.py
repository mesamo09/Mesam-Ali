import hashlib
import json
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .couriers import COURIER_ADAPTERS, get_courier_adapter
from .delivery_utils import broadcast_order_tracking_update, notify_rider_tracking_stopped
from .models import CourierTracking, CourierWebhookEvent, DeliveryStatusHistory
from .permissions import IsAdminUserRole
from .serializers import serialize_courier_tracking, serialize_delivery_assignment


@api_view(['POST'])
@permission_classes([AllowAny])
def courier_webhook_view(request, provider_slug: str):
    slug = (provider_slug or '').strip().lower()
    if slug not in COURIER_ADAPTERS:
        return Response({'error': 'Unsupported courier provider.'}, status=404)

    adapter = get_courier_adapter(slug)
    raw_body = request.body or b''
    payload_hash = hashlib.sha256(raw_body).hexdigest()

    try:
        payload = json.loads(raw_body.decode('utf-8')) if raw_body else {}
        if not isinstance(payload, dict):
            return Response({'error': 'Webhook payload must be a JSON object.'}, status=400)
    except (ValueError, UnicodeDecodeError):
        return Response({'error': 'Invalid JSON webhook payload.'}, status=400)

    sig_valid, sig_msg = adapter.verify_webhook_signature(raw_body, request.META)
    parsed = adapter.parse_webhook_payload(payload, raw_body)
    event_id = parsed['external_event_id']
    tracking_number = parsed['tracking_number']

    if not sig_valid:
        CourierWebhookEvent.objects.get_or_create(
            provider_slug=slug,
            external_event_id=f'invalid-{payload_hash[:24]}',
            defaults={
                'id': f'wh-{slug}-{payload_hash[:16]}',
                'tracking_number': tracking_number,
                'signature_valid': False,
                'payload_hash': payload_hash,
                'processing_status': 'rejected_invalid_signature',
                'raw_payload': payload,
            },
        )
        return Response({'error': sig_msg}, status=401)

    if not tracking_number:
        return Response({'error': 'Missing consignment / tracking number in webhook payload.'}, status=400)

    # Deduplicate replay events via unique (provider_slug, external_event_id)
    if CourierWebhookEvent.objects.filter(provider_slug=slug, external_event_id=event_id).exists():
        return Response({'status': 'ignored_duplicate', 'eventId': event_id}, status=200)

    ct = CourierTracking.objects.select_related('assignment', 'assignment__order', 'assignment__seller_order').filter(
        tracking_number__iexact=tracking_number
    ).first()

    if not ct:
        CourierWebhookEvent.objects.create(
            id=f'wh-{slug}-{payload_hash[:20]}',
            provider_slug=slug,
            external_event_id=event_id,
            tracking_number=tracking_number,
            signature_valid=True,
            payload_hash=payload_hash,
            processing_status='rejected_unknown_tracking',
            raw_payload=payload,
        )
        return Response({'error': f'Unknown tracking number: {tracking_number}.'}, status=404)

    CourierWebhookEvent.objects.create(
        id=f'wh-{slug}-{payload_hash[:20]}',
        provider_slug=slug,
        external_event_id=event_id,
        tracking_number=tracking_number,
        signature_valid=True,
        payload_hash=payload_hash,
        processing_status='processed',
        raw_payload=payload,
    )

    now = timezone.now()
    ct.external_status = parsed['external_status']
    ct.normalized_status = parsed['normalized_status']
    if parsed['coordinates_verified']:
        ct.verified_lat = parsed['verified_lat']
        ct.verified_lng = parsed['verified_lng']
        ct.coordinates_verified = True
    else:
        ct.verified_lat = None
        ct.verified_lng = None
        ct.coordinates_verified = False

    if parsed['estimated_arrival']:
        ct.estimated_arrival = parsed['estimated_arrival']
    ct.last_synced_at = now
    ct.raw_summary = parsed['raw_summary']
    ct.save()

    da = ct.assignment
    da.status = parsed['normalized_status']
    if parsed['estimated_arrival']:
        da.estimated_arrival = parsed['estimated_arrival']
    if da.status == 'delivered' and not da.completed_at:
        da.completed_at = now
        da.gps_sharing_active = False
    elif da.status == 'cancelled' and not da.cancelled_at:
        da.cancelled_at = now
        da.gps_sharing_active = False
    da.save()

    if da.order:
        if da.status == 'delivered':
            da.order.status = 'Delivered'
        elif da.status in {'picked_up', 'in_transit', 'arrived'} and da.order.status in {'Pending', 'Confirmed', 'Processing'}:
            da.order.status = 'Shipped'
        history = list(da.order.status_history or [])
        history.append({
            'status': da.order.status,
            'timestamp': now.strftime('%Y-%m-%d %H:%M'),
            'note': f'{ct.courier_name} update: {ct.external_status}',
        })
        da.order.status_history = history
        da.order.save()

    if da.seller_order:
        if da.status == 'delivered':
            da.seller_order.status = 'delivered'
            da.seller_order.delivered_at = now
        elif da.status == 'cancelled':
            da.seller_order.status = 'cancelled'
        elif da.status in {'picked_up', 'in_transit', 'arrived'}:
            da.seller_order.status = 'shipped'
        da.seller_order.save()

    DeliveryStatusHistory.objects.create(
        assignment=da,
        status=da.status,
        actor_role='courier',
        actor_id=ct.provider_slug,
        note=f'{ct.courier_name}: {ct.external_status}',
    )

    if da.status in {'delivered', 'cancelled'}:
        notify_rider_tracking_stopped(da.id, da.status, f'Courier reported {da.status}.')
    broadcast_order_tracking_update(da.order_id, event_type='courier.updated', note=ct.external_status)

    return Response({
        'status': 'processed',
        'eventId': event_id,
        'courierTracking': serialize_courier_tracking(ct),
    })


@api_view(['POST'])
@permission_classes([IsAdminUserRole])
def admin_sync_courier_view(request, assignment_id: str):
    ct = CourierTracking.objects.select_related('assignment', 'assignment__order').filter(
        assignment_id=assignment_id
    ).first()
    if not ct:
        return Response({'error': 'No courier tracking record found for this assignment.'}, status=404)

    adapter = get_courier_adapter(ct.provider_slug)
    try:
        snapshot = adapter.fetch_tracking_status(ct.tracking_number)
    except Exception as exc:
        return Response({'error': f'Courier API sync failed: {exc}'}, status=502)

    ct.tracking_url = snapshot.tracking_url or ct.tracking_url
    ct.external_status = snapshot.external_status
    ct.normalized_status = snapshot.normalized_status
    ct.verified_lat = snapshot.verified_lat if snapshot.coordinates_verified else None
    ct.verified_lng = snapshot.verified_lng if snapshot.coordinates_verified else None
    ct.coordinates_verified = snapshot.coordinates_verified
    ct.last_synced_at = timezone.now()
    ct.raw_summary = snapshot.raw_summary
    ct.save()

    da = ct.assignment
    da.status = snapshot.normalized_status
    da.save()

    broadcast_order_tracking_update(da.order_id, event_type='courier.synced', note=ct.external_status)
    return Response({
        'success': True,
        'assignment': serialize_delivery_assignment(da, include_customer_details=True),
    })
