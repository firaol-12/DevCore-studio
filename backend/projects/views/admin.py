"""Authenticated project endpoints (mounted under /api/admin/)."""
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.filters import SearchFilter
from rest_framework.generics import CreateAPIView, GenericAPIView
from rest_framework.mixins import DestroyModelMixin, UpdateModelMixin
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from accounts.permissions import CanPublish

from ..models import Project, ProjectImage
from ..permissions import IsCreatorOrAdmin
from ..serializers import (
    MAX_IMAGES_PER_PROJECT,
    ProjectImageSerializer,
    ProjectImageUpdateSerializer,
    ProjectSerializer,
)

BOOLEAN_FILTERS = ("is_public", "is_featured", "is_archived")
CHOICE_FILTERS = {"type": Project.Type.values, "status": Project.Status.values}
VISIBILITY_ACTIONS = {
    "publish", "unpublish", "archive", "unarchive", "feature", "unfeature",
}


def _parse_bool(name, raw):
    value = raw.strip().lower()
    if value in ("true", "1"):
        return True
    if value in ("false", "0"):
        return False
    raise ValidationError({name: "Use true or false."})


class ProjectViewSet(ModelViewSet):
    """CRUD for projects. Any authenticated member can create and edit.

    Delete is limited to the creator or an admin. Everything that changes what
    the public sees (publish, archive, feature) requires ``CanPublish``.
    """

    serializer_class = ProjectSerializer
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    filter_backends = [SearchFilter]
    search_fields = ["title", "short_description", "technologies__name"]
    pagination_class = None
    lookup_value_regex = r"\d+"

    def get_permissions(self):
        if self.action in VISIBILITY_ACTIONS:
            return [CanPublish()]
        if self.action == "destroy":
            return [IsAuthenticated(), IsCreatorOrAdmin()]
        return [IsAuthenticated()]

    def get_queryset(self):
        qs = Project.objects.prefetch_related("technologies", "contributors", "images")
        if self.action != "list":
            return qs
        params = self.request.query_params
        for name in BOOLEAN_FILTERS:
            if name in params:
                qs = qs.filter(**{name: _parse_bool(name, params[name])})
        for name, allowed in CHOICE_FILTERS.items():
            if name in params:
                if params[name] not in allowed:
                    raise ValidationError({name: f"Must be one of: {', '.join(allowed)}."})
                qs = qs.filter(**{name: params[name]})
        return qs

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    # -- visibility actions ---------------------------------------------------
    def _set_flags(self, **flags):
        project = self.get_object()
        for field, value in flags.items():
            setattr(project, field, value)
        project.save(update_fields=[*flags, "updated_at"])
        return Response(self.get_serializer(project).data)

    @extend_schema(request=None, responses=ProjectSerializer)
    @action(detail=True, methods=["post"], url_path="publish")
    def publish(self, request, pk=None):
        if self.get_object().is_archived:
            raise ValidationError({"detail": "Unarchive the project before publishing it."})
        return self._set_flags(is_public=True)

    @extend_schema(request=None, responses=ProjectSerializer)
    @action(detail=True, methods=["post"], url_path="unpublish")
    def unpublish(self, request, pk=None):
        return self._set_flags(is_public=False)

    @extend_schema(request=None, responses=ProjectSerializer)
    @action(detail=True, methods=["post"], url_path="archive")
    def archive(self, request, pk=None):
        # Archiving takes the project off the public site and leaves it a draft.
        return self._set_flags(is_archived=True, is_public=False, is_featured=False)

    @extend_schema(request=None, responses=ProjectSerializer)
    @action(detail=True, methods=["post"], url_path="unarchive")
    def unarchive(self, request, pk=None):
        return self._set_flags(is_archived=False)

    @extend_schema(request=None, responses=ProjectSerializer)
    @action(detail=True, methods=["post"], url_path="feature")
    def feature(self, request, pk=None):
        return self._set_flags(is_featured=True)

    @extend_schema(request=None, responses=ProjectSerializer)
    @action(detail=True, methods=["post"], url_path="unfeature")
    def unfeature(self, request, pk=None):
        return self._set_flags(is_featured=False)


class ProjectImageCreateView(CreateAPIView):
    """Upload an image to a project (multipart: image, order)."""

    serializer_class = ProjectImageSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def perform_create(self, serializer):
        project = get_object_or_404(Project, pk=self.kwargs["pk"])
        if project.images.count() >= MAX_IMAGES_PER_PROJECT:
            raise ValidationError(
                {"detail": f"A project can have at most {MAX_IMAGES_PER_PROJECT} images."}
            )
        serializer.save(project=project)


class ProjectImageDetailView(UpdateModelMixin, DestroyModelMixin, GenericAPIView):
    """Reorder (PATCH ``order``) or remove an image."""

    serializer_class = ProjectImageUpdateSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ["patch", "delete", "options"]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):
            return ProjectImage.objects.none()
        return ProjectImage.objects.filter(project_id=self.kwargs["pk"])

    def get_object(self):
        return get_object_or_404(self.get_queryset(), pk=self.kwargs["image_pk"])

    def patch(self, request, *args, **kwargs):
        return self.partial_update(request, *args, **kwargs)

    def delete(self, request, *args, **kwargs):
        return self.destroy(request, *args, **kwargs)

    def perform_destroy(self, instance):
        instance.image.delete(save=False)  # remove the stored file too
        instance.delete()
