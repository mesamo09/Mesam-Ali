import os
import requests
from .base import BaseCourierAdapter, NormalizedCourierSnapshot, _extract_verified_coordinates, normalize_courier_status


class LeopardsAdapter(BaseCourierAdapter):
    provider_slug = 'leopards'
    display_name = 'Leopards Courier'
    secret_env_var = 'LEOPARDS_WEBHOOK_SECRET'
    api_key_env_var = 'LEOPARDS_API_KEY'
    api_url_env_var = 'LEOPARDS_TRACKING_API_URL'
    signature_header = 'HTTP_X_LEOPARDS_SIGNATURE'
    default_tracking_url_template = 'https://www.leopardscourier.com/leopards-tracking?cn={tracking_number}'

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
                external_status='Use Leopards tracking portal or webhook updates',
                normalized_status='in_transit',
                coordinates_verified=False,
                raw_summary={'apiConfigured': False, 'message': 'Set LEOPARDS_API_KEY and LEOPARDS_TRACKING_API_URL for live Leopards sync.'},
            )

        resp = requests.post(
            api_url,
            json={'api_key': api_key, 'track_numbers': tracking_number},
            timeout=10,
        )
        resp.raise_for_status()
        data = resp.json() if resp.content else {}
        ext_status = str(data.get('booked_packet_status') or data.get('status') or 'In Transit')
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
