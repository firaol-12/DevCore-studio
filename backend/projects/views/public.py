"""Public, read-only project endpoints (mounted under /api/public/)."""
from django.db.models import Prefetch
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework.exceptions import ValidationError
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.permissions import AllowAny

from profiles.models import MemberProfile

from ..models import Project
from ..serializers import PublicProjectDetailSerializer, PublicProjectListSerializer


def public_projects():
    """The only queryset the public API may use: published and not archived."""
    return Project.objects.filter(is_public=True, is_archived=False)


class _PublicMixin:
    authentication_classes = []
    permission_classes = [AllowAny]
    pagination_class = None


class PublicProjectListView(_PublicMixin, ListAPIView):
    serializer_class = PublicProjectListSerializer

    @extend_schema(
        parameters=[
            OpenApiParameter("type", enum=Project.Type.values, required=False),
            OpenApiParameter("featured", bool, required=False),
        ]
    )
    def get(self, request, *args, **kwargs):
        return super().get(request, *args, **kwargs)

    def get_queryset(self):
        qs = public_projects().prefetch_related("technologies", "images")
        params = self.request.query_params
        if "type" in params:
            if params["type"] not in Project.Type.values:
                raise ValidationError(
                    {"type": f"Must be one of: {', '.join(Project.Type.values)}."}
                )
            qs = qs.filter(type=params["type"])
        if "featured" in params:
            value = params["featured"].strip().lower()
            if value not in ("true", "false", "1", "0"):
                raise ValidationError({"featured": "Use true or false."})
            qs = qs.filter(is_featured=value in ("true", "1"))
        return qs


class PublicProjectDetailView(_PublicMixin, RetrieveAPIView):
    serializer_class = PublicProjectDetailSerializer
    lookup_field = "slug"

    def get_queryset(self):
        # Contributors are shown only if their own profile is public and active.
        visible = MemberProfile.objects.filter(is_public=True, user__is_active=True)
        return public_projects().prefetch_related(
            "technologies",
            "images",
            Prefetch("contributors", queryset=visible, to_attr="public_contributors"),
        )
