from dataclasses import dataclass, field
import hashlib
import hmac
import os
from typing import Any, Mapping, Optional
from django.utils.dateparse import parse_datetime


@dataclass
class NormalizedCourierSnapshot:
    provider_slug: str
    courier_name: str
    tracking_number: str
    tracking_url: str = ''
    external_status: str = ''
    normalized_status: str = 'assigned'
    verified_lat: Optional[float] = None
    verified_lng: Optional[float] = None
    coordinates_verified: bool = False
    estimated_arrival: Optional[Any] = None
    raw_summary: dict = field(default_factory=dict)


def normalize_courier_status(raw_status: str) -> str:
    s = (raw_status or '').strip().lower()
    if not s:
        return 'in_transit'
    if any(k in s for k in ('deliver', 'pod', 'signed', 'completed')):
        return 'delivered'
    if any(k in s for k in ('cancel', 'void', 'return', 'rto')):
        return 'cancelled'
    if any(k in s for k in ('out for delivery', 'rider assigned', 'on delivery', 'arrived at dest')):
        return 'arrived'
    if any(k in s for k in ('transit', 'dispatched', 'shipped', 'manifest', 'departed', 'airway')):
        return 'in_transit'
    if any(k in s for k in ('picked', 'collected', 'received at origin')):
        return 'picked_up'
    if any(k in s for k in ('booked', 'created', 'label', 'accepted')):
        return 'accepted'
    return 'in_transit'


def _extract_verified_coordinates(payload: dict) -> tuple[Optional[float], Optional[float], bool]:
    """Only accept coordinates when explicitly flagged or provided as valid numeric telemetry."""
    if payload.get('coordinates_verified') is False:
        return None, None, False
    lat_raw = payload.get('lat', payload.get('latitude'))
    lng_raw = payload.get('lng', payload.get('longitude'))
    if lat_raw is None or lng_raw is None:
        loc = payload.get('location')
        if isinstance(loc, dict):
            lat_raw = loc.get('lat', loc.get('latitude'))
            lng_raw = loc.get('lng', loc.get('longitude'))
    if lat_raw is None or lng_raw is None:
        return None, None, False
    try:
        lat = float(lat_raw)
        lng = float(lng_raw)
    except (TypeError, ValueError):
        return None, None, False
    if not (-90.0 <= lat <= 90.0 and -180.0 <= lng <= 180.0):
        return None, None, False
    if lat == 0.0 and lng == 0.0:
        return None, None, False
    return lat, lng, True


class BaseCourierAdapter:
    provider_slug = 'manual'
    display_name = 'Manual Courier'
    secret_env_var = 'MESAM_COURIER_WEBHOOK_SECRET'
    api_key_env_var = ''
    api_url_env_var = ''
    signature_header = 'HTTP_X_COURIER_SIGNATURE'
    default_tracking_url_template = ''

    def build_tracking_url(self, tracking_number: str) -> str:
        tn = (tracking_number or '').strip()
        if not tn or not self.default_tracking_url_template:
            return ''
        return self.default_tracking_url_template.format(tracking_number=tn)

    def get_webhook_secret(self) -> str:
        specific = os.environ.get(self.secret_env_var, '').strip()
        if specific:
            return specific
        return os.environ.get('MESAM_COURIER_WEBHOOK_SECRET', '').strip()

    def verify_webhook_signature(self, raw_body: bytes, meta: Mapping[str, Any], header_value: str = '') -> tuple[bool, str]:
        secret = self.get_webhook_secret()
        if not secret:
            return False, f'Webhook secret ({self.secret_env_var}) is not configured on the server.'

        sig = (header_value or meta.get(self.signature_header) or meta.get('HTTP_X_COURIER_SIGNATURE') or '').strip()
        if not sig:
            return False, 'Missing courier webhook signature header.'

        cleaned_sig = sig[7:].strip() if sig.lower().startswith('sha256=') else sig
        expected = hmac.new(secret.encode('utf-8'), raw_body, hashlib.sha256).hexdigest()
        if not hmac.compare_digest(cleaned_sig.lower(), expected.lower()):
            return False, 'Invalid webhook HMAC signature.'
        return True, 'verified'

    def parse_webhook_payload(self, payload: dict, raw_body: bytes) -> dict:
        tracking_number = str(
            payload.get('trackingNumber')
            or payload.get('tracking_number')
            or payload.get('cn')
            or payload.get('consignmentNumber')
            or ''
        ).strip()
        external_event_id = str(
            payload.get('eventId')
            or payload.get('event_id')
            or payload.get('id')
            or ''
        ).strip()
        if not external_event_id:
            external_event_id = hashlib.sha256(raw_body).hexdigest()[:36]

        external_status = str(
            payload.get('status')
            or payload.get('checkpointStatus')
            or payload.get('current_status')
            or 'Updated'
        ).strip()
        normalized_status = normalize_courier_status(
            str(payload.get('normalizedStatus') or external_status)
        )
        lat, lng, coords_verified = _extract_verified_coordinates(payload)
        eta_raw = payload.get('estimatedArrival') or payload.get('eta')
        eta = parse_datetime(str(eta_raw)) if eta_raw else None
        location_label = str(payload.get('hub') or payload.get('city') or payload.get('locationName') or '').strip()

        return {
            'external_event_id': external_event_id,
            'tracking_number': tracking_number,
            'external_status': external_status,
            'normalized_status': normalized_status,
            'verified_lat': lat,
            'verified_lng': lng,
            'coordinates_verified': coords_verified,
            'estimated_arrival': eta,
            'raw_summary': {
                'provider': self.display_name,
                'hub': location_label,
                'remarks': str(payload.get('remarks') or payload.get('note') or '').strip(),
                'coordinatesVerified': coords_verified,
            },
        }

    def fetch_tracking_status(self, tracking_number: str) -> NormalizedCourierSnapshot:
        """
        Subclasses integrate external REST tracking APIs when credentials are set in env.
        If credentials are not configured, return an honest status snapshot with coordinates_verified=False.
        """
        return NormalizedCourierSnapshot(
            provider_slug=self.provider_slug,
            courier_name=self.display_name,
            tracking_number=tracking_number,
            tracking_url=self.build_tracking_url(tracking_number),
            external_status='Tracked via courier portal / webhook',
            normalized_status='in_transit',
            coordinates_verified=False,
            raw_summary={
                'apiConfigured': bool(self.api_key_env_var and os.environ.get(self.api_key_env_var, '').strip()),
                'message': 'Live GPS telemetry is not provided unless supplied by verified courier webhook/API coordinates.',
            },
        )
