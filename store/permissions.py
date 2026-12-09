from rest_framework.permissions import BasePermission
from .auth_utils import get_user_rider_profile, is_user_admin


class IsAdminUserRole(BasePermission):
    message = 'Administrator authorization required.'

    def has_permission(self, request, view):
        return bool(request.user and getattr(request.user, 'is_authenticated', False) and is_user_admin(request.user))


class IsVerifiedRider(BasePermission):
    message = 'Verified delivery rider access required.'

    def has_permission(self, request, view):
        user = request.user
        if not user or not getattr(user, 'is_authenticated', False):
            return False
        if is_user_admin(user):
            return True
        rider = get_user_rider_profile(user)
        return bool(rider and rider.is_verified)


class IsAssignedRider(BasePermission):
    message = 'You are not assigned to this active delivery.'

    def has_object_permission(self, request, view, obj):
        user = request.user
        if not user or not getattr(user, 'is_authenticated', False):
            return False
        if is_user_admin(user):
            return True
        rider = get_user_rider_profile(user)
        return bool(rider and rider.is_verified and obj.rider_id == rider.id)


class IsOrderOwnerOrAdmin(BasePermission):
    message = 'Please sign in as the order owner to view tracking details.'

    def has_object_permission(self, request, view, order):
        user = request.user
        if is_user_admin(user):
            return True
        if order.user_id:
            return bool(user and getattr(user, 'is_authenticated', False) and user.id == order.user_id)
        return True
