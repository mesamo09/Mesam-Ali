import logging
import os
from typing import Optional
import requests
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.utils import timezone

from .models import (
    DeliveryAssignment,
    DeliveryStatusHistory,
    Order,
    RiderCurrentLocation,
    RiderProfile,
)
from .serializers import serialize_delivery_assignment

logger = logging.getLogger(__name__)


def order_tracking_group(order_id: str) -> str:
    safe_id = ''.join(ch if ch.isalnum() or ch in '-_' else '_' for ch in str(order_id))
    return f'order_tracking_{safe_id}'


def rider_assignment_group(assignment_id: str) -> str:
    safe_id = ''.join(ch if ch.isalnum() or ch in '-_' else '_' for ch in str(assignment_id))
    return f'rider_assignment_{safe_id}'


def geocode_order_destination(order: Order) -> tuple[Optional[float], Optional[float]]:
    """
    Resolve destination coordinates only when GOOGLE_MAPS_SERVER_API_KEY is configured.
    Returns (None, None) when unavailable rather than fabricating coordinates.
    """
    api_key = os.environ.get('GOOGLE_MAPS_SERVER_API_KEY', '').strip()
    if not api_key:
        return None, None

    address_query = ', '.join(
        part.strip()
        for part in [order.shipping_address, order.city, order.postal_code, 'Pakistan']
        if part and part.strip()
    )
    if not address_query:
        return None, None

    try:
        resp = requests.get(
            'https://maps.googleapis.com/maps/api/geocode/json',
            params={'address': address_query, 'key': api_key},
            timeout=6,
        )
        if resp.status_code != 200:
            return None, None
        payload = resp.json()
        if payload.get('status') != 'OK' or not payload.get('results'):
            return None, None
        loc = payload['results'][0].get('geometry', {}).get('location', {})
        lat = loc.get('lat')
        lng = loc.get('lng')
        if isinstance(lat, (int, float)) and isinstance(lng, (int, float)):
            return float(lat), float(lng)
    except Exception as exc:
        logger.warning('Server geocoding skipped for order %s: %s', order.id, exc)
    return None, None


def broadcast_order_tracking_update(order_id: str, event_type: str = 'tracking.updated', note: str = '') -> None:
    channel_layer = get_channel_layer()
    if not channel_layer:
        return
    assignments = (
        DeliveryAssignment.objects.select_related(
            'order', 'seller_order', 'rider__user', 'current_location', 'courier_tracking'
        )
        .prefetch_related('history_entries')
        .filter(order_id=order_id)
    )
    serialized = [
        serialize_delivery_assignment(da, include_customer_details=False)
        for da in assignments
    ]
    try:
        async_to_sync(channel_layer.group_send)(
            order_tracking_group(order_id),
            {
                'type': 'tracking_event',
                'eventType': event_type,
                'orderId': order_id,
                'note': note,
                'assignments': serialized,
                'serverTime': timezone.now().isoformat(),
            },
        )
    except Exception as exc:
        logger.warning('Failed to broadcast tracking update for %s: %s', order_id, exc)


def notify_rider_tracking_stopped(assignment_id: str, status_val: str, reason: str) -> None:
    channel_layer = get_channel_layer()
    if not channel_layer:
        return
    try:
        async_to_sync(channel_layer.group_send)(
            rider_assignment_group(assignment_id),
            {
                'type': 'rider_control_event',
                'eventType': 'tracking.stopped',
                'assignmentId': assignment_id,
                'status': status_val,
                'reason': reason,
                'serverTime': timezone.now().isoformat(),
            },
        )
    except Exception as exc:
        logger.warning('Failed to notify rider stop for %s: %s', assignment_id, exc)


def stop_active_assignments_for_order(
    order: Order,
    target_status: str,
    note: str,
    actor_role: str = 'admin',
    actor_id: str = '',
) -> None:
    active_assignments = DeliveryAssignment.objects.filter(
        order=order,
        status__in=['assigned', 'accepted', 'picked_up', 'in_transit', 'arrived'],
    )
    now = timezone.now()
    for da in active_assignments:
        da.status = target_status
        da.gps_sharing_active = False
        if target_status == 'delivered' and not da.completed_at:
            da.completed_at = now
        elif target_status == 'cancelled' and not da.cancelled_at:
            da.cancelled_at = now
        da.save()
        DeliveryStatusHistory.objects.create(
            assignment=da,
            status=target_status,
            actor_role=actor_role,
            actor_id=actor_id,
            note=note,
        )
        notify_rider_tracking_stopped(da.id, target_status, note)

    broadcast_order_tracking_update(order.id, event_type='tracking.stopped', note=note)


def record_rider_gps_update(
    assignment: DeliveryAssignment,
    rider: RiderProfile,
    data: dict,
) -> tuple[bool, str, Optional[RiderCurrentLocation]]:
    if not assignment.is_active_for_rider() or assignment.rider_id != rider.id:
        return False, 'GPS sharing is stopped because this delivery is no longer active for your account.', None

    if not assignment.gps_sharing_active and assignment.status not in {'in_transit', 'arrived', 'picked_up', 'accepted'}:
        return False, 'Start the delivery before transmitting live GPS coordinates.', None

    client_ts = data.get('clientTimestamp') or timezone.now()
    seq = int(data.get('sequence') or 0)

    existing = RiderCurrentLocation.objects.filter(assignment=assignment).first()
    if existing:
        if seq > 0 and existing.last_sequence > 0 and seq <= existing.last_sequence:
            return False, 'Stale GPS sequence rejected.', existing
        if seq == 0 and client_ts < existing.client_timestamp:
            return False, 'Out-of-order GPS timestamp ignored.', existing

    loc, _ = RiderCurrentLocation.objects.update_or_create(
        assignment=assignment,
        defaults={
            'rider': rider,
            'latitude': float(data['latitude']),
            'longitude': float(data['longitude']),
            'accuracy_meters': data.get('accuracyMeters'),
            'speed_mps': data.get('speedMps'),
            'heading_deg': data.get('headingDeg'),
            'client_timestamp': client_ts,
            'last_sequence': seq if seq > 0 else ((existing.last_sequence + 1) if existing else 1),
        },
    )

    if not assignment.gps_sharing_active:
        assignment.gps_sharing_active = True
        assignment.save(update_fields=['gps_sharing_active', 'updated_at'])

    broadcast_order_tracking_update(assignment.order_id, event_type='location.updated')
    return True, 'ok', loc
