import os
import requests
from .base import BaseCourierAdapter, NormalizedCourierSnapshot, _extract_verified_coordinates, normalize_courier_status


class TraxAdapter(BaseCourierAdapter):
    provider_slug = 'trax'
    display_name = 'Trax Logistics'
    secret_env_var = 'TRAX_WEBHOOK_SECRET'
    api_key_env_var = 'TRAX_API_KEY'
    api_url_env_var = 'TRAX_TRACKING_API_URL'
    signature_header = 'HTTP_X_TRAX_SIGNATURE'
    default_tracking_url_template = 'https://sonic.pk/tracking?tracking_number={tracking_number}'

    def fetch_tracking_status(self, tracking_number: str) -> NormalizedCourierSnapshot:
        api_key = os.environ.get(self.api_key_env_var, '').strip()
        api_url = os.environ.get(self.api_url_env_var, '').strip()
        tracking_url = self.build_tracking_url(tracking_number)
        if not api_key or not api_url:
            return NormalizedCourierSnapshot(
                provider_slug=self.provider_slug,
                courier_name=self.display_name,
                tracking_number=tracking_number,
                tracking_url=tracking_url,
                external_status='Use Trax Sonic tracking portal or webhook updates',
                normalized_status='in_transit',
                coordinates_verified=False,
                raw_summary={'apiConfigured': False, 'message': 'Set TRAX_API_KEY and TRAX_TRACKING_API_URL for live Trax API sync.'},
            )

        resp = requests.get(
            api_url,
            params={'tracking_number': tracking_number},
            headers={'Authorization': api_key, 'Accept': 'application/json'},
            timeout=10,
        )
        resp.raise_for_status()
        data = resp.json() if resp.content else {}
        ext_status = str(data.get('current_status') or data.get('status') or 'In Transit')
        lat, lng, coords_verified = _extract_verified_coordinates(data)
        return NormalizedCourierSnapshot(
            provider_slug=self.provider_slug,
            courier_name=self.display_name,
            tracking_number=tracking_number,
            tracking_url=tracking_url,
            external_status=ext_status,
            normalized_status=normalize_courier_status(ext_status),
            verified_lat=lat,
            verified_lng=lng,
            coordinates_verified=coords_verified,
            raw_summary={'apiConfigured': True, 'coordinatesVerified': coords_verified},
        )
