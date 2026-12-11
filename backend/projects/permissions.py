from rest_framework.permissions import BasePermission


class IsCreatorOrAdmin(BasePermission):
    """Object-level: the project's creator or an admin."""

    def has_object_permission(self, request, view, obj):
        user = request.user
        if not (user and user.is_authenticated and user.is_active):
            return False
        return user.is_admin or (obj.created_by_id is not None and obj.created_by_id == user.pk)
