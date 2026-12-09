import random
from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from django.utils.text import slugify
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .auth_utils import get_or_create_customer_profile, get_user_rider_profile, is_user_admin
from .couriers import get_courier_adapter
from .delivery_utils import (
    broadcast_order_tracking_update,
    geocode_order_destination,
    notify_rider_tracking_stopped,
    record_rider_gps_update,
)
from .models import (
    CourierTracking,
    CourierWebhookEvent,
    DeliveryAssignment,
    DeliveryStatusHistory,
    Order,
    RiderProfile,
    SellerOrder,
)
from .permissions import IsAdminUserRole, IsVerifiedRider
from .serializers import (
    serialize_delivery_assignment,
    serialize_rider_profile,
    serialize_webhook_event,
)
from .serializers_drf import (
    AssignDeliverySerializer,
    RiderCreateSerializer,
    RiderLocationUpdateSerializer,
    RiderUpdateSerializer,
)


@api_view(['GET'])
@permission_classes([AllowAny])
def order_tracking_detail_view(request, order_id: str):
    order = (
        Order.objects.prefetch_related(
            'delivery_assignments__rider__user',
            'delivery_assignments__current_location',
            'delivery_assignments__courier_tracking',
            'delivery_assignments__history_entries',
        )
        .filter(id__iexact=order_id.strip())
        .first()
    )
    if not order:
        return Response({'error': f'No order found matching {order_id}.'}, status=404)

    user = request.user if getattr(request.user, 'is_authenticated', False) else None
    is_admin = is_user_admin(user)
    is_owner = bool(user and order.user_id and user.id == order.user_id)

    # Enforce strict authorization if order belongs to a registered user account
    if order.user_id and not (is_owner or is_admin):
        return Response({'error': 'Please sign in as the order owner to access live tracking.'}, status=403)

    assignments_payload = [
        serialize_delivery_assignment(da, include_customer_details=False)
        for da in order.delivery_assignments.all()
    ]

    # Mask exact street address if guest lookup on unauthenticated seeded order
    can_see_full_address = bool(is_owner or is_admin or not order.user_id)
    destination_summary = {
        'city': order.city,
        'address': order.shipping_address if can_see_full_address else '',
    }

    return Response({
        'orderId': order.id,
        'status': order.status,
        'trackingNumber': order.tracking_number or '',
        'estimatedDelivery': order.estimated_delivery or '',
        'destination': destination_summary,
        'assignments': assignments_payload,
        'serverTime': timezone.now().isoformat(),
    })


@api_view(['GET'])
@permission_classes([IsVerifiedRider])
def rider_assignments_view(request):
    user = request.user
    rider = get_user_rider_profile(user)
    if is_user_admin(user) and not rider:
        assignments = (
            DeliveryAssignment.objects.select_related(
                'order', 'seller_order', 'rider__user', 'current_location', 'courier_tracking'
            )
            .prefetch_related('history_entries', 'order__items')
            .filter(delivery_mode='own_rider')
            .order_by('-created_at')
        )
    elif rider:
        assignments = (
            DeliveryAssignment.objects.select_related(
                'order', 'seller_order', 'rider__user', 'current_location', 'courier_tracking'
            )
            .prefetch_related('history_entries', 'order__items')
            .filter(rider=rider)
            .order_by('-created_at')
        )
    else:
        return Response({'error': 'Rider profile not found.'}, status=404)

    # Only share customer PII on active assigned orders (hide customer contact info once completed/cancelled/reassigned)
    payload = [
        serialize_delivery_assignment(da, include_customer_details=da.is_active_for_rider())
        for da in assignments
    ]
    return Response({
        'rider': serialize_rider_profile(rider, include_email=True) if rider else None,
        'assignments': payload,
    })


@api_view(['POST'])
@permission_classes([IsVerifiedRider])
def rider_start_delivery_view(request, assignment_id: str):
    da = DeliveryAssignment.objects.select_related('order', 'rider__user').filter(id=assignment_id).first()
    if not da:
        return Response({'error': 'Delivery assignment not found.'}, status=404)

    rider = get_user_rider_profile(request.user)
    if not is_user_admin(request.user) and (not rider or da.rider_id != rider.id):
        return Response({'error': 'You are not assigned to this delivery.'}, status=403)

    if da.delivery_mode != 'own_rider' or da.status in {'delivered', 'cancelled', 'reassigned'}:
        return Response({'error': 'Cannot start a closed or reassigned delivery.'}, status=400)

    now = timezone.now()
    da.status = 'in_transit'
    da.gps_sharing_active = True
    if not da.started_at:
        da.started_at = now
    da.save()

    if da.order.status in {'Pending', 'Confirmed', 'Processing'}:
        da.order.status = 'Shipped'
        history = list(da.order.status_history or [])
        history.append({
            'status': 'Shipped',
            'timestamp': now.strftime('%Y-%m-%d %H:%M'),
            'note': f'Mesam Rider ({da.rider.user.get_full_name() if da.rider else "Assigned Rider"}) started live delivery.',
        })
        da.order.status_history = history
        da.order.save()

    if da.seller_order and da.seller_order.status in {'pending', 'processing'}:
        da.seller_order.status = 'shipped'
        da.seller_order.dispatched_at = now
        da.seller_order.save()

    DeliveryStatusHistory.objects.create(
        assignment=da,
        status='in_transit',
        actor_role='rider',
        actor_id=str(request.user.id),
        note='Rider started delivery and enabled live GPS sharing.',
    )

    broadcast_order_tracking_update(da.order_id, event_type='delivery.started', note='Rider is on the way.')
    da = DeliveryAssignment.objects.select_related(
        'order', 'seller_order', 'rider__user', 'current_location', 'courier_tracking'
    ).prefetch_related('history_entries', 'order__items').get(id=da.id)
    return Response({'success': True, 'assignment': serialize_delivery_assignment(da, include_customer_details=True)})


@api_view(['POST'])
@permission_classes([IsVerifiedRider])
def rider_complete_delivery_view(request, assignment_id: str):
    da = DeliveryAssignment.objects.select_related('order', 'seller_order', 'rider__user').filter(id=assignment_id).first()
    if not da:
        return Response({'error': 'Delivery assignment not found.'}, status=404)

    rider = get_user_rider_profile(request.user)
    if not is_user_admin(request.user) and (not rider or da.rider_id != rider.id):
        return Response({'error': 'You are not assigned to this delivery.'}, status=403)

    if da.status in {'cancelled', 'reassigned'}:
        return Response({'error': 'Cannot complete a cancelled or reassigned delivery.'}, status=400)

    note = str(request.data.get('note') or 'Delivered to customer by Mesam rider.').strip()
    now = timezone.now()
    da.status = 'delivered'
    da.gps_sharing_active = False
    da.completed_at = now
    da.save()

    if da.seller_order and da.seller_order.status != 'cancelled':
        da.seller_order.status = 'delivered'
        da.seller_order.delivered_at = now
        da.seller_order.save()

    # Check if all non-cancelled assignments on the parent order are delivered
    remaining_active = DeliveryAssignment.objects.filter(
        order=da.order,
        status__in=['assigned', 'accepted', 'picked_up', 'in_transit', 'arrived'],
    ).exists()
    if not remaining_active:
        da.order.status = 'Delivered'
        history = list(da.order.status_history or [])
        history.append({
            'status': 'Delivered',
            'timestamp': now.strftime('%Y-%m-%d %H:%M'),
            'note': note,
        })
        da.order.status_history = history
        da.order.save()

    DeliveryStatusHistory.objects.create(
        assignment=da,
        status='delivered',
        actor_role='rider',
        actor_id=str(request.user.id),
        note=note,
    )

    notify_rider_tracking_stopped(da.id, 'delivered', 'Delivery completed.')
    broadcast_order_tracking_update(da.order_id, event_type='delivery.completed', note=note)
    da = DeliveryAssignment.objects.select_related(
        'order', 'seller_order', 'rider__user', 'current_location', 'courier_tracking'
    ).prefetch_related('history_entries', 'order__items').get(id=da.id)
    return Response({'success': True, 'assignment': serialize_delivery_assignment(da, include_customer_details=False)})


@api_view(['POST'])
@permission_classes([IsVerifiedRider])
def rider_location_update_view(request, assignment_id: str):
    da = DeliveryAssignment.objects.select_related('order', 'rider__user').filter(id=assignment_id).first()
    if not da:
        return Response({'error': 'Delivery assignment not found.'}, status=404)

    rider = get_user_rider_profile(request.user)
    if not rider or da.rider_id != rider.id:
        return Response({'error': 'You are not assigned to this delivery.'}, status=403)

    serializer = RiderLocationUpdateSerializer(data=request.data)
    if not serializer.is_valid():
        return Response({'error': 'Invalid GPS coordinates payload.', 'details': serializer.errors}, status=400)

    ok, msg, loc = record_rider_gps_update(da, rider, serializer.validated_data)
    if not ok:
        status_code = 409 if 'stopped' in msg.lower() else 400
        return Response({'error': msg}, status=status_code)

    return Response({
        'success': True,
        'location': {
            'latitude': loc.latitude,
            'longitude': loc.longitude,
            'accuracyMeters': loc.accuracy_meters,
            'updatedAt': loc.updated_at.isoformat(),
            'sequence': loc.last_sequence,
        },
    })


@api_view(['GET', 'POST'])
@permission_classes([IsAdminUserRole])
def admin_riders_view(request):
    if request.method == 'GET':
        riders = RiderProfile.objects.select_related('user').all().order_by('-created_at')
        return Response({
            'riders': [serialize_rider_profile(r, include_email=True) for r in riders],
        })

    serializer = RiderCreateSerializer(data=request.data)
    if not serializer.is_valid():
        return Response({'error': 'Invalid rider details.', 'details': serializer.errors}, status=400)

    data = serializer.validated_data
    email = data['email'].strip().lower()
    full_name = data['name'].strip()
    password = (data.get('password') or '').strip()

    user = User.objects.filter(Q(email__iexact=email) | Q(username__iexact=email)).first()
    if user:
        if RiderProfile.objects.filter(user=user).exists():
            return Response({'error': 'A rider profile already exists for this email.'}, status=400)
    else:
        if len(password) < 6:
            return Response({'error': 'Password (min 6 chars) is required for a new rider account.'}, status=400)
        parts = full_name.split(' ', 1)
        user = User.objects.create_user(
            username=email,
            email=email,
            password=password,
            first_name=parts[0],
            last_name=parts[1] if len(parts) > 1 else '',
        )

    profile = get_or_create_customer_profile(user)
    if profile.role == 'customer':
        profile.role = 'rider'
    profile.phone = data.get('phone') or profile.phone
    profile.city = data.get('city') or profile.city
    profile.save()

    rider = RiderProfile.objects.create(
        id=f'rider-{slugify(full_name)[:20] or "staff"}-{random.randint(100, 999)}',
        user=user,
        phone=data.get('phone') or profile.phone,
        vehicle_type=data['vehicleType'],
        vehicle_plate=data.get('vehiclePlate', '').upper(),
        city=data['city'],
        is_verified=data['isVerified'],
        is_available=data['isAvailable'],
    )
    return Response({'success': True, 'rider': serialize_rider_profile(rider, include_email=True)}, status=201)


@api_view(['PATCH'])
@permission_classes([IsAdminUserRole])
def admin_rider_detail_view(request, rider_id: str):
    rider = RiderProfile.objects.select_related('user').filter(id=rider_id).first()
    if not rider:
        return Response({'error': 'Rider profile not found.'}, status=404)

    serializer = RiderUpdateSerializer(data=request.data, partial=True)
    if not serializer.is_valid():
        return Response({'error': 'Invalid update payload.', 'details': serializer.errors}, status=400)

    d = serializer.validated_data
    if 'phone' in d:
        rider.phone = d['phone']
    if 'vehicleType' in d:
        rider.vehicle_type = d['vehicleType']
    if 'vehiclePlate' in d:
        rider.vehicle_plate = d['vehiclePlate'].upper()
    if 'city' in d:
        rider.city = d['city']
    if 'isVerified' in d:
        rider.is_verified = d['isVerified']
    if 'isAvailable' in d:
        rider.is_available = d['isAvailable']
    rider.save()
    return Response({'success': True, 'rider': serialize_rider_profile(rider, include_email=True)})


@api_view(['GET'])
@permission_classes([IsAdminUserRole])
def admin_deliveries_view(request):
    assignments = (
        DeliveryAssignment.objects.select_related(
            'order', 'seller_order', 'rider__user', 'current_location', 'courier_tracking'
        )
        .prefetch_related('history_entries', 'order__items')
        .all()
        .order_by('-created_at')
    )
    riders = RiderProfile.objects.select_related('user').all().order_by('-created_at')
    webhooks = CourierWebhookEvent.objects.all().order_by('-received_at')[:30]
    return Response({
        'assignments': [serialize_delivery_assignment(da, include_customer_details=True) for da in assignments],
        'riders': [serialize_rider_profile(r, include_email=True) for r in riders],
        'webhookEvents': [serialize_webhook_event(w) for w in webhooks],
    })


@api_view(['POST'])
@permission_classes([IsAdminUserRole])
@transaction.atomic
def admin_assign_delivery_view(request):
    serializer = AssignDeliverySerializer(data=request.data)
    if not serializer.is_valid():
        return Response({'error': 'Invalid dispatch payload.', 'details': serializer.errors}, status=400)

    d = serializer.validated_data
    order = Order.objects.filter(id=d['orderId']).first()
    if not order:
        return Response({'error': 'Order not found.'}, status=404)

    seller_order = None
    if d.get('sellerOrderId'):
        seller_order = SellerOrder.objects.filter(id=d['sellerOrderId'], parent_order=order).first()
        if not seller_order:
            return Response({'error': 'Seller sub-order not found on this order.'}, status=404)

    # Mark any previous active assignment for the same order/seller_order as reassigned & stop GPS sharing
    existing_filter = Q(order=order, status__in=['assigned', 'accepted', 'picked_up', 'in_transit', 'arrived'])
    if seller_order:
        existing_filter &= Q(seller_order=seller_order)
    else:
        existing_filter &= Q(seller_order__isnull=True)

    for prev in DeliveryAssignment.objects.filter(existing_filter):
        prev.status = 'reassigned'
        prev.gps_sharing_active = False
        prev.save()
        DeliveryStatusHistory.objects.create(
            assignment=prev,
            status='reassigned',
            actor_role='admin',
            actor_id=str(request.user.id),
            note='Reassigned by administrator. Prior GPS sharing stopped.',
        )
        notify_rider_tracking_stopped(prev.id, 'reassigned', 'Delivery was reassigned by administrator.')

    dest_lat = d.get('destinationLat')
    dest_lng = d.get('destinationLng')
    if dest_lat is None or dest_lng is None:
        dest_lat, dest_lng = geocode_order_destination(order)

    mode = d['deliveryMode']
    now = timezone.now()
    da_id = f'da-{order.id.lower()}-{int(now.timestamp())}-{random.randint(10, 99)}'

    if mode == 'own_rider':
        rider = RiderProfile.objects.select_related('user').filter(id=d['riderId']).first()
        if not rider or not rider.is_verified:
            return Response({'error': 'Selected rider profile is not verified.'}, status=400)

        da = DeliveryAssignment.objects.create(
            id=da_id,
            order=order,
            seller_order=seller_order,
            delivery_mode='own_rider',
            rider=rider,
            assigned_by=request.user,
            status='assigned',
            gps_sharing_active=False,
            destination_lat=dest_lat,
            destination_lng=dest_lng,
            destination_label=d.get('destinationLabel') or f'{order.shipping_address}, {order.city}',
        )
        note = d.get('note') or f'Assigned to Mesam Rider {rider.user.get_full_name() or rider.user.email}.'
        DeliveryStatusHistory.objects.create(
            assignment=da,
            status='assigned',
            actor_role='admin',
            actor_id=str(request.user.id),
            note=note,
        )
        if seller_order:
            seller_order.courier_name = f'Mesam Rider ({rider.user.get_full_name() or rider.city})'
            seller_order.save(update_fields=['courier_name', 'updated_at'])
    else:
        provider_slug = d.get('providerSlug') or 'manual'
        adapter = get_courier_adapter(provider_slug)
        courier_name = (d.get('courierName') or '').strip() or adapter.display_name
        tracking_number = d['trackingNumber'].strip()
        tracking_url = (d.get('trackingUrl') or '').strip() or adapter.build_tracking_url(tracking_number)

        da = DeliveryAssignment.objects.create(
            id=da_id,
            order=order,
            seller_order=seller_order,
            delivery_mode='third_party_courier',
            assigned_by=request.user,
            status='in_transit',
            gps_sharing_active=False,
            destination_lat=dest_lat,
            destination_lng=dest_lng,
            destination_label=d.get('destinationLabel') or f'{order.shipping_address}, {order.city}',
        )
        CourierTracking.objects.create(
            id=f'ct-{da.id}',
            assignment=da,
            provider_slug=provider_slug,
            courier_name=courier_name,
            tracking_number=tracking_number,
            tracking_url=tracking_url,
            external_status='Dispatched / Consignment Booked',
            normalized_status='in_transit',
            coordinates_verified=False,
            last_synced_at=now,
        )
        note = d.get('note') or f'Dispatched via {courier_name} (Tracking: {tracking_number}).'
        DeliveryStatusHistory.objects.create(
            assignment=da,
            status='in_transit',
            actor_role='admin',
            actor_id=str(request.user.id),
            note=note,
        )
        order.tracking_number = tracking_number
        if order.status in {'Pending', 'Confirmed', 'Processing'}:
            order.status = 'Shipped'
        history = list(order.status_history or [])
        history.append({'status': order.status, 'timestamp': now.strftime('%Y-%m-%d %H:%M'), 'note': note})
        order.status_history = history
        order.save()

        if seller_order:
            seller_order.courier_name = courier_name
            seller_order.tracking_number = tracking_number
            seller_order.status = 'shipped'
            seller_order.dispatched_at = now
            seller_order.save()

    broadcast_order_tracking_update(order.id, event_type='assignment.updated', note=note)
    da = DeliveryAssignment.objects.select_related(
        'order', 'seller_order', 'rider__user', 'current_location', 'courier_tracking'
    ).prefetch_related('history_entries', 'order__items').get(id=da.id)
    return Response({'success': True, 'assignment': serialize_delivery_assignment(da, include_customer_details=True)}, status=201)
