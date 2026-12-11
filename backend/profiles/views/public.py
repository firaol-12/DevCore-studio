"""Public, read-only team endpoints (mounted under /api/public/)."""
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.permissions import AllowAny

from ..models import MemberProfile
from ..serializers import PublicTeamDetailSerializer, PublicTeamListSerializer


class _PublicTeamMixin:
    authentication_classes = []
    permission_classes = [AllowAny]
    pagination_class = None

    def get_queryset(self):
        return (
            MemberProfile.objects.filter(is_public=True, user__is_active=True)
            .prefetch_related("skills", "social_links")
            .order_by("display_order", "full_name", "id")
        )


class PublicTeamListView(_PublicTeamMixin, ListAPIView):
    serializer_class = PublicTeamListSerializer


class PublicTeamDetailView(_PublicTeamMixin, RetrieveAPIView):
    serializer_class = PublicTeamDetailSerializer
    lookup_field = "slug"
