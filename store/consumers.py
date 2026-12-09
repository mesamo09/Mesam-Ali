import json
from urllib.parse import parse_qs
from channels.db import database_sync_to_async
from channels.generic.websocket import AsyncWebsocketConsumer
from django.utils import timezone
from django.utils.dateparse import parse_datetime

from .auth_utils import get_user_from_token, get_user_rider_profile, is_user_admin
from .delivery_utils import (
    order_tracking_group,
    record_rider_gps_update,
    rider_assignment_group,
)
from .models import DeliveryAssignment, Order
from .serializers import serialize_delivery_assignment


class BaseTokenWebSocketConsumer(AsyncWebsocketConsumer):
    async def authenticate_scope(self):
        token = ''
        selected_subprotocol = None
        subprotocols = self.scope.get('subprotocols') or []
        if 'mesam-ws' in subprotocols:
            selected_subprotocol = 'mesam-ws'
            for proto in subprotocols:
                if proto != 'mesam-ws' and proto.strip():
                    token = proto.strip()
                    break

        if not token:
            query_raw = (self.scope.get('query_string') or b'').decode('utf-8')
            params = parse_qs(query_raw)
            token = (params.get('token') or [''])[0].strip()

        user = await database_sync_to_async(get_user_from_token)(token) if token else None
        return user, selected_subprotocol


class OrderTrackingConsumer(BaseTokenWebSocketConsumer):
    async def connect(self):
        self.order_id = self.scope['url_route']['kwargs']['order_id']
        user, subprotocol = await self.authenticate_scope()
        allowed, initial_payload = await self._authorize_and_load(user, self.order_id)
        if not allowed:
            await self.close(code=4403)
            return

        self.group_name = order_tracking_group(self.order_id)
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept(subprotocol=subprotocol)
        await self.send(text_data=json.dumps(initial_payload))

    async def disconnect(self, close_code):
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def tracking_event(self, event):
        await self.send(text_data=json.dumps({
            'type': event.get('eventType', 'tracking.updated'),
            'orderId': event.get('orderId'),
            'note': event.get('note', ''),
            'assignments': event.get('assignments', []),
            'serverTime': event.get('serverTime'),
        }))

    @database_sync_to_async
    def _authorize_and_load(self, user, order_id: str):
        order = (
            Order.objects.prefetch_related(
                'delivery_assignments__rider__user',
                'delivery_assignments__current_location',
                'delivery_assignments__courier_tracking',
                'delivery_assignments__history_entries',
            )
            .filter(id__iexact=order_id)
            .first()
        )
        if not order:
            return False, {}
        if order.user_id and not (is_user_admin(user) or (user and user.id == order.user_id)):
            return False, {}
        assignments = [
            serialize_delivery_assignment(da, include_customer_details=False)
            for da in order.delivery_assignments.all()
        ]
        return True, {
            'type': 'tracking.snapshot',
            'orderId': order.id,
            'assignments': assignments,
            'serverTime': timezone.now().isoformat(),
        }


class RiderGPSConsumer(BaseTokenWebSocketConsumer):
    async def connect(self):
        self.assignment_id = self.scope['url_route']['kwargs']['assignment_id']
        self.user, subprotocol = await self.authenticate_scope()
        allowed = await self._authorize_rider(self.user, self.assignment_id)
        if not allowed:
            await self.close(code=4403)
            return

        self.group_name = rider_assignment_group(self.assignment_id)
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept(subprotocol=subprotocol)
        await self.send(text_data=json.dumps({
            'type': 'rider.connected',
            'assignmentId': self.assignment_id,
            'serverTime': timezone.now().isoformat(),
        }))

    async def disconnect(self, close_code):
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def receive(self, text_data=None, bytes_data=None):
        if not text_data:
            return
        try:
            payload = json.loads(text_data)
        except ValueError:
            await self.send(text_data=json.dumps({'type': 'error', 'error': 'Invalid JSON payload.'}))
            return

        ok, msg = await self._handle_gps_message(self.user, self.assignment_id, payload)
        if not ok:
            await self.send(text_data=json.dumps({'type': 'gps.rejected', 'error': msg}))
            if 'stopped' in msg.lower():
                await self.send(text_data=json.dumps({
                    'type': 'tracking.stopped',
                    'assignmentId': self.assignment_id,
                    'reason': msg,
                }))
        else:
            await self.send(text_data=json.dumps({
                'type': 'gps.ack',
                'assignmentId': self.assignment_id,
                'serverTime': timezone.now().isoformat(),
            }))

    async def rider_control_event(self, event):
        await self.send(text_data=json.dumps({
            'type': event.get('eventType', 'tracking.stopped'),
            'assignmentId': event.get('assignmentId'),
            'status': event.get('status'),
            'reason': event.get('reason'),
            'serverTime': event.get('serverTime'),
        }))

    @database_sync_to_async
    def _authorize_rider(self, user, assignment_id: str) -> bool:
        if not user or not getattr(user, 'is_authenticated', False):
            return False
        rider = get_user_rider_profile(user)
        if not rider or not rider.is_verified:
            return False
        da = DeliveryAssignment.objects.filter(id=assignment_id).first()
        return bool(da and da.rider_id == rider.id and da.is_active_for_rider())

    @database_sync_to_async
    def _handle_gps_message(self, user, assignment_id: str, payload: dict) -> tuple[bool, str]:
        rider = get_user_rider_profile(user)
        da = DeliveryAssignment.objects.select_related('order', 'rider').filter(id=assignment_id).first()
        if not da or not rider:
            return False, 'Delivery assignment is unavailable.'

        try:
            lat = float(payload.get('latitude'))
            lng = float(payload.get('longitude'))
        except (TypeError, ValueError):
            return False, 'Invalid latitude/longitude values.'

        if not (-90.0 <= lat <= 90.0 and -180.0 <= lng <= 180.0):
            return False, 'Latitude/longitude out of bounds.'

        acc = payload.get('accuracyMeters')
        spd = payload.get('speedMps')
        hdg = payload.get('headingDeg')
        ts_raw = payload.get('clientTimestamp')
        client_ts = parse_datetime(str(ts_raw)) if ts_raw else timezone.now()
        if not client_ts:
            client_ts = timezone.now()

        ok, msg, _ = record_rider_gps_update(
            da,
            rider,
            {
                'latitude': lat,
                'longitude': lng,
                'accuracyMeters': float(acc) if acc is not None else None,
                'speedMps': float(spd) if spd is not None else None,
                'headingDeg': float(hdg) if hdg is not None else None,
                'clientTimestamp': client_ts,
                'sequence': int(payload.get('sequence') or 0),
            },
        )
        return ok, msg
