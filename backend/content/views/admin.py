"""Authenticated content endpoints (mounted under /api/admin/content/)."""
from django.core.validators import FileExtensionValidator
from django.db import transaction
from drf_spectacular.utils import OpenApiResponse, extend_schema, extend_schema_view, inline_serializer
from rest_framework import serializers, status
from rest_framework.decorators import action
from rest_framework.generics import GenericAPIView, RetrieveUpdateAPIView
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.viewsets import GenericViewSet

from accounts.permissions import CanPublish
from profiles.validators import ALLOWED_EXTENSIONS

from .. import services
from ..models import AboutSection, HeroSection, Service, SiteSettings, TeamSectionIntro
from ..schemas import AboutData, HeroData, ServiceData, SiteSettingsData, TeamSectionData
from ..serializers import (
    AboutEnvelopeSerializer,
    HeroEnvelopeSerializer,
    OverviewSerializer,
    ServiceEnvelopeSerializer,
    SiteSettingsEnvelopeSerializer,
    TeamSectionEnvelopeSerializer,
)
from ..validators import validate_logo

ConflictSerializer = inline_serializer(
    "RevisionConflict",
    fields={
        "detail": serializers.CharField(),
        "current_revision": serializers.IntegerField(),
    },
)


class PublishRequestSerializer(serializers.Serializer):
    revision = serializers.IntegerField(min_value=0, required=False)


class LogoUploadSerializer(serializers.Serializer):
    logo = serializers.FileField(
        allow_empty_file=False,
        validators=[FileExtensionValidator(ALLOWED_EXTENSIONS), validate_logo],
    )


def conflict_response(exc: services.RevisionConflict) -> Response:
    return Response(
        {"detail": "The content changed since you loaded it.", "current_revision": exc.current},
        status=status.HTTP_409_CONFLICT,
    )


def _parse_expected_revision(value):
    if isinstance(value, bool) or not isinstance(value, int) or value < 0:
        raise serializers.ValidationError(
            {"expected_revision": ["Must be a non-negative integer."]}
        )
    return value


def section_schema(data_serializer, envelope_serializer):
    """Per-section OpenAPI docs for GET, PUT and PATCH."""
    responses = {
        200: envelope_serializer,
        409: OpenApiResponse(ConflictSerializer, description="Stale expected_revision."),
    }
    return extend_schema_view(
        get=extend_schema(responses=envelope_serializer),
        put=extend_schema(request=data_serializer, responses=responses),
        patch=extend_schema(request=data_serializer, responses=responses),
    )


class SingletonSectionView(RetrieveUpdateAPIView):
    """Read the envelope of a singleton section and edit its draft.

    The body is the section data. An optional ``expected_revision`` key is
    removed from the body and compared with the stored revision (409 on mismatch).
    """

    model = None
    data_serializer = None
    envelope_serializer = None
    permission_classes = [IsAuthenticated]
    parser_classes = [JSONParser]
    http_method_names = ["get", "put", "patch", "head", "options"]

    def get_serializer_class(self):
        return self.envelope_serializer

    def get_object(self):
        return self.model.load()

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        if not isinstance(request.data, dict):
            raise serializers.ValidationError(
                {"non_field_errors": ["Invalid data. Expected a dictionary."]}
            )
        data = dict(request.data)
        expected = data.pop("expected_revision", None)
        if expected is not None:
            expected = _parse_expected_revision(expected)
        instance = self.get_object()
        try:
            row = services.update_draft(
                self.model, instance, data, request.user,
                partial=partial, expected_revision=expected,
            )
        except services.RevisionConflict as exc:
            return conflict_response(exc)
        return Response(self.get_serializer(row).data)


class SiteSettingsView(SingletonSectionView):
    model = SiteSettings
    data_serializer = SiteSettingsData
    envelope_serializer = SiteSettingsEnvelopeSerializer


class HeroSectionView(SingletonSectionView):
    model = HeroSection
    data_serializer = HeroData
    envelope_serializer = HeroEnvelopeSerializer


class AboutSectionView(SingletonSectionView):
    model = AboutSection
    data_serializer = AboutData
    envelope_serializer = AboutEnvelopeSerializer


class TeamSectionView(SingletonSectionView):
    model = TeamSectionIntro
    data_serializer = TeamSectionData
    envelope_serializer = TeamSectionEnvelopeSerializer


for _view in (SiteSettingsView, HeroSectionView, AboutSectionView, TeamSectionView):
    section_schema(_view.data_serializer, _view.envelope_serializer)(_view)


class SingletonPublishView(GenericAPIView):
    """Publish the draft of a singleton section. Optional body ``{"revision": n}``."""

    model = None
    envelope_serializer = None
    permission_classes = [CanPublish]
    parser_classes = [JSONParser]
    http_method_names = ["post", "options"]

    def get_serializer_class(self):
        return PublishRequestSerializer

    def post(self, request, *args, **kwargs):
        body = PublishRequestSerializer(data=request.data or {})
        body.is_valid(raise_exception=True)
        instance = self.model.load()
        try:
            row = services.publish_section(
                self.model, instance.pk, request.user,
                expected_revision=body.validated_data.get("revision"),
            )
        except services.RevisionConflict as exc:
            return conflict_response(exc)
        return Response(
            self.envelope_serializer(row, context=self.get_serializer_context()).data
        )


def _publish_schema(view):
    return extend_schema(
        request=PublishRequestSerializer,
        responses={
            200: view.envelope_serializer,
            400: OpenApiResponse(description="Draft is incomplete or invalid."),
            409: OpenApiResponse(ConflictSerializer, description="Stale revision."),
        },
    )(view)


class SiteSettingsPublishView(SingletonPublishView):
    model = SiteSettings
    envelope_serializer = SiteSettingsEnvelopeSerializer


class HeroPublishView(SingletonPublishView):
    model = HeroSection
    envelope_serializer = HeroEnvelopeSerializer


class AboutPublishView(SingletonPublishView):
    model = AboutSection
    envelope_serializer = AboutEnvelopeSerializer


class TeamSectionPublishView(SingletonPublishView):
    model = TeamSectionIntro
    envelope_serializer = TeamSectionEnvelopeSerializer


for _view in (SiteSettingsPublishView, HeroPublishView, AboutPublishView, TeamSectionPublishView):
    _publish_schema(_view)


@extend_schema_view(
    post=extend_schema(
        request={"multipart/form-data": LogoUploadSerializer},
        responses=SiteSettingsEnvelopeSerializer,
    ),
    delete=extend_schema(request=None, responses=SiteSettingsEnvelopeSerializer),
)
class SiteSettingsLogoView(GenericAPIView):
    """Upload (multipart ``logo``) or clear the draft logo."""

    serializer_class = LogoUploadSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]
    http_method_names = ["post", "delete", "options"]

    def _envelope(self, row):
        return SiteSettingsEnvelopeSerializer(row, context=self.get_serializer_context()).data

    def post(self, request, *args, **kwargs):
        serializer = LogoUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)  # errors are keyed ``logo``
        row = services.set_draft_logo(request.user, serializer.validated_data["logo"])
        return Response(self._envelope(row), status=status.HTTP_200_OK)

    def delete(self, request, *args, **kwargs):
        row = services.clear_draft_logo(request.user)
        return Response(self._envelope(row))


class ReorderSerializer(serializers.Serializer):
    ids = serializers.ListField(child=serializers.IntegerField())


PublishBlockedSerializer = inline_serializer(
    "PublishAllBlocked",
    fields={"services": serializers.DictField(child=serializers.DictField())},
)

_SERVICE_WRITE_RESPONSES = {
    200: ServiceEnvelopeSerializer,
    400: OpenApiResponse(description="Invalid service data."),
    409: OpenApiResponse(ConflictSerializer, description="Stale expected_revision."),
}


class ServiceViewSet(GenericViewSet):
    """Draft CRUD, per-service publishing, reordering and publish-all for services.

    ``reorder`` and ``publish-all`` are collection routes; ``lookup_value_regex``
    keeps them from matching the detail route.
    """

    serializer_class = ServiceEnvelopeSerializer
    parser_classes = [JSONParser]
    pagination_class = None
    lookup_value_regex = r"\d+"
    queryset = Service.objects.all()
    CAN_PUBLISH_ACTIONS = {"destroy", "publish", "unpublish", "publish_all"}

    def get_permissions(self):
        if self.action in self.CAN_PUBLISH_ACTIONS:
            return [CanPublish()]
        return [IsAuthenticated()]

    def _envelope(self, row):
        return ServiceEnvelopeSerializer(row, context=self.get_serializer_context()).data

    def _envelopes(self, rows):
        return [self._envelope(r) for r in rows]

    @extend_schema(responses=ServiceEnvelopeSerializer(many=True))
    def list(self, request, *args, **kwargs):
        rows = sorted(
            Service.objects.all(),
            key=lambda r: ((r.draft_data or {}).get("order", 0), r.pk),
        )
        return Response(self._envelopes(rows))

    @extend_schema(
        request=ServiceData,
        responses={
            201: ServiceEnvelopeSerializer,
            400: OpenApiResponse(description="Invalid data or the service cap is reached."),
        },
    )
    def create(self, request, *args, **kwargs):
        if not isinstance(request.data, dict):
            raise serializers.ValidationError(
                {"non_field_errors": ["Invalid data. Expected a dictionary."]}
            )
        row = services.create_service(dict(request.data), request.user)
        return Response(self._envelope(row), status=status.HTTP_201_CREATED)

    @extend_schema(responses=ServiceEnvelopeSerializer)
    def retrieve(self, request, *args, **kwargs):
        return Response(self._envelope(self.get_object()))

    def _update(self, request, partial):
        if not isinstance(request.data, dict):
            raise serializers.ValidationError(
                {"non_field_errors": ["Invalid data. Expected a dictionary."]}
            )
        data = dict(request.data)
        expected = data.pop("expected_revision", None)
        if expected is not None:
            expected = _parse_expected_revision(expected)
        instance = self.get_object()
        try:
            row = services.update_draft(
                Service, instance, data, request.user,
                partial=partial, expected_revision=expected,
            )
        except services.RevisionConflict as exc:
            return conflict_response(exc)
        return Response(self._envelope(row))

    @extend_schema(request=ServiceData, responses=_SERVICE_WRITE_RESPONSES)
    def update(self, request, *args, **kwargs):
        return self._update(request, partial=False)

    @extend_schema(request=ServiceData, responses=_SERVICE_WRITE_RESPONSES)
    def partial_update(self, request, *args, **kwargs):
        return self._update(request, partial=True)

    @extend_schema(request=None, responses={204: None})
    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        with transaction.atomic():
            instance.delete()  # ContactMessage.service is SET_NULL
            transaction.on_commit(services.invalidate_home_cache)
        return Response(status=status.HTTP_204_NO_CONTENT)

    @extend_schema(
        request=PublishRequestSerializer,
        responses={
            200: ServiceEnvelopeSerializer,
            400: OpenApiResponse(description="Draft is incomplete or invalid."),
            409: OpenApiResponse(ConflictSerializer, description="Stale revision."),
        },
    )
    @action(detail=True, methods=["post"], url_path="publish")
    def publish(self, request, pk=None):
        body = PublishRequestSerializer(data=request.data or {})
        body.is_valid(raise_exception=True)
        instance = self.get_object()
        try:
            row = services.publish_section(
                Service, instance.pk, request.user,
                expected_revision=body.validated_data.get("revision"),
            )
        except services.RevisionConflict as exc:
            return conflict_response(exc)
        return Response(self._envelope(row))

    @extend_schema(request=None, responses=ServiceEnvelopeSerializer)
    @action(detail=True, methods=["post"], url_path="unpublish")
    def unpublish(self, request, pk=None):
        instance = self.get_object()
        row = services.unpublish_service(instance.pk, request.user)
        return Response(self._envelope(row))

    @extend_schema(
        request=ReorderSerializer,
        responses={
            200: ServiceEnvelopeSerializer(many=True),
            400: OpenApiResponse(description="ids must list every service exactly once."),
        },
    )
    @action(detail=False, methods=["post"], url_path="reorder")
    def reorder(self, request):
        body = ReorderSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        rows = services.reorder_services(body.validated_data["ids"], request.user)
        return Response(self._envelopes(rows))

    @extend_schema(
        request=None,
        responses={
            200: ServiceEnvelopeSerializer(many=True),
            400: OpenApiResponse(PublishBlockedSerializer, description="Services that cannot be published, keyed by id."),
        },
    )
    @action(detail=False, methods=["post"], url_path="publish-all")
    def publish_all(self, request):
        try:
            services.publish_all_services(request.user)
        except services.PublishBlocked as exc:
            return Response({"services": exc.errors}, status=status.HTTP_400_BAD_REQUEST)
        rows = sorted(
            Service.objects.all(),
            key=lambda r: ((r.draft_data or {}).get("order", 0), r.pk),
        )
        return Response(self._envelopes(rows))


@extend_schema(
    responses=inline_serializer("ContentPreview", fields={"preview": serializers.BooleanField()})
)
class PreviewView(APIView):
    """Draft preview of the whole landing page. Never cached."""

    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "head", "options"]

    def get(self, request, *args, **kwargs):
        response = Response(services.build_preview_payload(request))
        response["Cache-Control"] = "no-store"
        return response


@extend_schema(responses=OverviewSerializer)
class OverviewView(APIView):
    """Counts and recent items for the admin dashboard."""

    permission_classes = [IsAuthenticated]
    http_method_names = ["get", "head", "options"]

    def get(self, request, *args, **kwargs):
        return Response(OverviewSerializer(services.build_overview()).data)
