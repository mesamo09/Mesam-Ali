import secrets
from datetime import timedelta
from typing import Optional
from django.contrib.auth.models import User
from django.utils import timezone
from .models import AuthSession, CustomerProfile, RiderProfile, SellerProfile


SESSION_TTL_DAYS = 7


def create_auth_session(user: User) -> AuthSession:
    AuthSession.objects.filter(expires_at__lte=timezone.now()).delete()
    token = secrets.token_urlsafe(48)
    return AuthSession.objects.create(
        token=token,
        user=user,
        expires_at=timezone.now() + timedelta(days=SESSION_TTL_DAYS),
    )


def get_user_from_token(token: str) -> Optional[User]:
    cleaned = (token or '').strip()
    if not cleaned:
        return None
    session = AuthSession.objects.select_related('user').filter(token=cleaned).first()
    if session and not session.is_expired() and session.user.is_active:
        return session.user
    return None


def get_user_from_request(request) -> Optional[User]:
    auth_header = request.headers.get('Authorization', '')
    if auth_header.startswith('Bearer '):
        user = get_user_from_token(auth_header[7:])
        if user:
            return user
    if getattr(request, 'user', None) and request.user.is_authenticated:
        return request.user
    return None


def get_or_create_customer_profile(user: User) -> CustomerProfile:
    profile, _ = CustomerProfile.objects.get_or_create(
        user=user,
        defaults={
            'role': 'admin' if (user.is_staff or user.is_superuser) else 'customer',
            'is_seller': False,
        },
    )
    return profile


def is_user_admin(user: Optional[User]) -> bool:
    if not user or not user.is_authenticated:
        return False
    if user.is_staff or user.is_superuser:
        return True
    profile = get_or_create_customer_profile(user)
    return profile.role == 'admin'


def get_user_seller_profile(user: User) -> Optional[SellerProfile]:
    sp = SellerProfile.objects.filter(user=user).first()
    if sp:
        return sp
    return SellerProfile.objects.filter(support_email__iexact=user.email).first()


def get_user_rider_profile(user: User) -> Optional[RiderProfile]:
    if not user or not user.is_authenticated:
        return None
    return RiderProfile.objects.filter(user=user).first()
