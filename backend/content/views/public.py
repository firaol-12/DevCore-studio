"""Public content endpoints (mounted under /api/public/)."""
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiResponse, extend_schema, inline_serializer
from rest_framework import serializers
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from profiles.serializers import PublicTeamListSerializer
from projects.serializers import PublicProjectListSerializer

from .. import services
from ..schemas import AboutData, HeroData, ServiceData, SiteSettingsData, TeamSectionData
from ..serializers import ContactSerializer
from ..throttles import ContactBurstThrottle, ContactThrottle


class HomeSiteSettingsSerializer(SiteSettingsData):
    logo_url = serializers.CharField(allow_null=True)


class HomeServiceSerializer(ServiceData):
    id = serializers.IntegerField()


class HomeResponseSerializer(serializers.Serializer):
    """Documentation-only shape of GET /api/public/home/. Unpublished sections are null."""

    site_settings = HomeSiteSettingsSerializer(allow_null=True)
    hero = HeroData(allow_null=True)
    about = AboutData(allow_null=True)
    services = HomeServiceSerializer(many=True)
    team_section = TeamSectionData(allow_null=True)
    featured_projects = PublicProjectListSerializer(many=True)
    team_preview = PublicTeamListSerializer(many=True)


class _PublicMixin:
    authentication_classes = []
    permission_classes = [AllowAny]


ContactAcceptedSerializer = inline_serializer(
    "ContactAccepted", {"detail": serializers.CharField()}
)
ContactErrorSerializer = inline_serializer(
    "ContactError", {"detail": serializers.CharField()}
)
CONTACT_ACCEPTED_MESSAGE = "Thanks, your message was received."


class ContactView(_PublicMixin, APIView):
    """Accept a contact message. Honeypot hits get the same 201 response."""

    throttle_classes = [ContactBurstThrottle, ContactThrottle]

    @extend_schema(
        request=ContactSerializer,
        responses={
            201: ContactAcceptedSerializer,
            400: OpenApiResponse(
                description="Validation errors keyed by field name.",
                response=OpenApiTypes.OBJECT,
            ),
            429: ContactErrorSerializer,
        },
        auth=[],
        summary="Send a contact message",
    )
    def post(self, request):
        serializer = ContactSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        services.submit_contact(serializer.validated_data, request)
        return Response({"detail": CONTACT_ACCEPTED_MESSAGE}, status=201)


class PublicHomeView(_PublicMixin, APIView):
    """Published sections plus live featured projects and team preview."""

    @extend_schema(responses=HomeResponseSerializer)
    def get(self, request):
        return Response(services.build_home_payload(request))
