from rest_framework.permissions import BasePermission

from .models import Role, User


def _is_active_user(u):
    return bool(u and u.is_authenticated and u.is_active)


class IsAdmin(BasePermission):
    def has_permission(self, request, view):
        u = request.user
        return bool(_is_active_user(u) and u.role == Role.ADMIN)


class CanPublish(IsAdmin):
    """Only admins may publish content."""


class IsOwnerOrAdmin(BasePermission):
    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated)

    def has_object_permission(self, request, view, obj):
        u = request.user
        if not _is_active_user(u):
            return False
        if u.role == Role.ADMIN:
            return True
        owner = obj if isinstance(obj, User) else getattr(obj, "user", None) or getattr(obj, "owner", None)
        return owner is not None and owner.pk == u.pk
