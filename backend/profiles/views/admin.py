"""Authenticated profile endpoints (mounted under /api/admin/)."""
from rest_framework.filters import SearchFilter
from rest_framework.generics import ListAPIView, RetrieveUpdateAPIView
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated

from accounts.permissions import IsAdmin

from ..models import MemberProfile
from ..serializers import MemberDirectorySerializer, MemberProfileSerializer


def _profiles():
    return MemberProfile.objects.select_related("user").prefetch_related(
        "skills", "social_links"
    )


class MyProfileView(RetrieveUpdateAPIView):
    """Read or edit the caller's own profile. Nobody else's is reachable here."""

    serializer_class = MemberProfileSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    http_method_names = ["get", "patch", "head", "options"]

    def get_object(self):
        return MemberProfile.for_user(self.request.user)


class MemberListView(ListAPIView):
    """Searchable team directory for any authenticated user (?search=...)."""

    serializer_class = MemberDirectorySerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [SearchFilter]
    search_fields = ["full_name", "title", "skills__name"]
    pagination_class = None

    def get_queryset(self):
        return _profiles()


class MemberProfileDetailView(RetrieveUpdateAPIView):
    """GET: any authenticated user. PATCH: admins only. Addressed by user id."""

    serializer_class = MemberDirectorySerializer
    parser_classes = [JSONParser, MultiPartParser, FormParser]
    http_method_names = ["get", "patch", "head", "options"]
    lookup_field = "user_id"
    lookup_url_kwarg = "pk"

    def get_permissions(self):
        if self.request.method == "PATCH":
            return [IsAdmin()]
        return [IsAuthenticated()]

    def get_queryset(self):
        return _profiles()
