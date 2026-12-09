from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed
from .auth_utils import get_user_from_token


class BearerSessionAuthentication(BaseAuthentication):
    """Authenticates DRF API views using Mesam AuthSession bearer tokens."""

    keyword = 'Bearer'

    def authenticate(self, request):
        auth_header = request.headers.get('Authorization', '')
        if not auth_header:
            # Check underlying Django session user (if authenticated in admin/session)
            django_req = getattr(request, '_request', request)
            raw_user = getattr(django_req, 'user', None)
            if raw_user and getattr(raw_user, 'is_authenticated', False):
                return (raw_user, None)
            return None

        parts = auth_header.split(' ', 1)
        if len(parts) != 2 or parts[0].lower() != 'bearer':
            return None

        token = parts[1].strip()
        user = get_user_from_token(token)
        if not user:
            raise AuthenticationFailed('Session expired or invalid authentication token.')
        return (user, token)

    def authenticate_header(self, request):
        return self.keyword
