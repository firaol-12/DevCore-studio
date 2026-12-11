"""Public, read-only team endpoints (mounted under /api/public/)."""
from django.db.models import Prefetch
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.permissions import AllowAny

from projects.models import Project

from ..models import MemberProfile
from ..serializers import PublicTeamDetailSerializer, PublicTeamListSerializer


def public_team_profiles():
    """Public, active member profiles in display order."""
    return (
        MemberProfile.objects.filter(is_public=True, user__is_active=True)
        .prefetch_related("skills", "social_links")
        .order_by("display_order", "full_name", "id")
    )


class _PublicTeamMixin:
    authentication_classes = []
    permission_classes = [AllowAny]
    pagination_class = None

    def get_queryset(self):
        return public_team_profiles()


class PublicTeamListView(_PublicTeamMixin, ListAPIView):
    serializer_class = PublicTeamListSerializer


class PublicTeamDetailView(_PublicTeamMixin, RetrieveAPIView):
    serializer_class = PublicTeamDetailSerializer
    lookup_field = "slug"

    def get_queryset(self):
        projects = Project.objects.filter(is_public=True, is_archived=False).prefetch_related(
            "technologies", "images"
        )
        return super().get_queryset().prefetch_related(
            Prefetch("projects", queryset=projects, to_attr="public_projects")
        )
