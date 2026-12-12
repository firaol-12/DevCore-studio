"""Admin envelope serializers and public allow-list serializers for content sections."""
import unicodedata

from rest_framework import serializers
from rest_framework.exceptions import ErrorDetail

from .models import Service
from .validators import has_hidden_control_chars
from .schemas import (
    AboutData,
    HeroData,
    ServiceData,
    SiteSettingsData,
    TeamSectionData,
)


def _file_url(field_file, request=None):
    """URL of an ImageField value, or None when empty. Absolute when a request is available."""
    if not field_file or not field_file.name:
        return None
    url = field_file.url
    return request.build_absolute_uri(url) if request is not None else url


# --------------------------------------------------------------------------- admin


class ContentEnvelopeSerializer(serializers.Serializer):
    """Read-only admin view of a publishable row: draft, published copy and metadata."""

    data_serializer = None  # set by subclasses

    draft = serializers.SerializerMethodField()
    published = serializers.SerializerMethodField()
    state = serializers.CharField(read_only=True)
    revision = serializers.IntegerField(read_only=True)
    updated_at = serializers.DateTimeField(read_only=True)
    updated_by = serializers.IntegerField(source="updated_by_id", read_only=True, allow_null=True)
    published_at = serializers.DateTimeField(read_only=True)
    published_by = serializers.IntegerField(source="published_by_id", read_only=True, allow_null=True)

    def _render(self, raw):
        return self.data_serializer(raw).data

    def get_draft(self, obj) -> dict:
        return dict(self._render(obj.draft_data))

    def get_published(self, obj) -> dict | None:
        if obj.published_data is None:
            return None
        return dict(self._render(obj.published_data))


class SiteSettingsEnvelopeSerializer(ContentEnvelopeSerializer):
    data_serializer = SiteSettingsData

    def get_draft(self, obj) -> dict:
        data = super().get_draft(obj)
        data["logo_url"] = _file_url(obj.draft_logo, self.context.get("request"))
        return data

    def get_published(self, obj) -> dict | None:
        data = super().get_published(obj)
        if data is not None:
            data["logo_url"] = _file_url(obj.published_logo, self.context.get("request"))
        return data


class HeroEnvelopeSerializer(ContentEnvelopeSerializer):
    data_serializer = HeroData


class AboutEnvelopeSerializer(ContentEnvelopeSerializer):
    data_serializer = AboutData


class TeamSectionEnvelopeSerializer(ContentEnvelopeSerializer):
    data_serializer = TeamSectionData


class ServiceEnvelopeSerializer(ContentEnvelopeSerializer):
    data_serializer = ServiceData

    id = serializers.IntegerField(read_only=True)


# --------------------------------------------------------------------------- public


class PublicSectionSerializer(serializers.Serializer):
    """Serializes ``instance.published_data`` through the schema allow-list.

    Only keys declared on the schema are emitted, so stray stored keys never leak.
    """

    data_serializer = None

    def to_representation(self, instance):
        return dict(self.data_serializer(instance.published_data or {}).data)


class PublicSiteSettingsSerializer(PublicSectionSerializer):
    data_serializer = SiteSettingsData

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data["logo_url"] = _file_url(instance.published_logo, self.context.get("request"))
        return data


class PublicHeroSerializer(PublicSectionSerializer):
    data_serializer = HeroData


class PublicAboutSerializer(PublicSectionSerializer):
    data_serializer = AboutData


class PublicTeamSectionSerializer(PublicSectionSerializer):
    data_serializer = TeamSectionData


class PublicServiceSerializer(PublicSectionSerializer):
    data_serializer = ServiceData

    def to_representation(self, instance):
        data = super().to_representation(instance)
        return {"id": instance.pk, **data}


# --------------------------------------------------------------------------- contact


def _has_control_chars(value: str) -> bool:
    return any(unicodedata.category(ch) == "Cc" for ch in value)


class _SingleLineCharField(serializers.CharField):
    """Trimmed string that rejects any control character (newlines included)."""

    def run_validation(self, data=serializers.empty):
        # Runs before DRF trims/short-circuits blank values, so "\x0b" cannot vanish silently.
        if has_hidden_control_chars(data, False):
            self.fail("control_chars")
        return super().run_validation(data)

    def to_internal_value(self, data):
        value = super().to_internal_value(data)
        if _has_control_chars(value):
            self.fail("control_chars")
        return value

    default_error_messages = {"control_chars": "Control characters are not allowed."}


class _MessageCharField(serializers.CharField):
    """Message text: newlines/tabs allowed, other control characters rejected before trimming."""

    def run_validation(self, data=serializers.empty):
        # Runs before DRF trims/short-circuits blank values, so "\x0b" cannot vanish silently.
        if has_hidden_control_chars(data, True):
            raise serializers.ValidationError("Control characters are not allowed.")
        return super().run_validation(data)


class _EmailField(serializers.EmailField):
    def run_validation(self, data=serializers.empty):
        # Runs before DRF trims/short-circuits blank values, so "\x0b" cannot vanish silently.
        if has_hidden_control_chars(data, False):
            raise serializers.ValidationError("Control characters are not allowed.")
        return super().run_validation(data)


class ContactSerializer(serializers.Serializer):
    name = _SingleLineCharField(min_length=2, max_length=100)
    email = _EmailField(max_length=254)
    subject = _SingleLineCharField(max_length=150, required=False, allow_blank=True, default="")
    message = _MessageCharField(min_length=10, max_length=5000)
    service = serializers.IntegerField(required=False, allow_null=True, default=None)
    website = serializers.CharField(required=False, allow_blank=True, default="", max_length=500)

    def validate_email(self, value):
        if _has_control_chars(value):
            raise serializers.ValidationError("Control characters are not allowed.")
        return value

    def validate_message(self, value):
        # Newlines/tabs are allowed; other control characters are not.
        if any(unicodedata.category(ch) == "Cc" and ch not in "\n\r\t" for ch in value):
            raise serializers.ValidationError("Control characters are not allowed.")
        if not any(ch.isalnum() for ch in value):
            raise serializers.ValidationError("Message must contain letters or digits.")
        return value

    def validate_service(self, value):
        if value is None:
            return None
        if not Service.objects.filter(pk=value, published_data__isnull=False).exists():
            raise serializers.ValidationError("Unknown service.")
        return value

    def to_internal_value(self, data):
        # Missing/invalid-type service ids must give the same message as unpublished ones.
        try:
            return super().to_internal_value(data)
        except serializers.ValidationError as exc:
            if isinstance(exc.detail, dict) and "service" in exc.detail:
                exc.detail["service"] = [ErrorDetail("Unknown service.", code="invalid")]
            raise


# --------------------------------------------------------------------------- overview


class OverviewMembersSerializer(serializers.Serializer):
    total = serializers.IntegerField()
    active = serializers.IntegerField()
    public_profiles = serializers.IntegerField()


class OverviewProjectsSerializer(serializers.Serializer):
    total = serializers.IntegerField()
    published = serializers.IntegerField()
    draft = serializers.IntegerField()
    archived = serializers.IntegerField()
    featured = serializers.IntegerField()


class OverviewContentSerializer(serializers.Serializer):
    published = serializers.IntegerField()
    modified = serializers.IntegerField()
    unpublished = serializers.IntegerField()
    total = serializers.IntegerField()


class OverviewContactSerializer(serializers.Serializer):
    total = serializers.IntegerField()
    unread = serializers.IntegerField()
    notification_failed = serializers.IntegerField()


class OverviewRecentProfileSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    full_name = serializers.CharField()
    slug = serializers.CharField()
    is_public = serializers.BooleanField()
    updated_at = serializers.DateTimeField()


class OverviewRecentProjectSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    title = serializers.CharField()
    slug = serializers.CharField()
    status = serializers.CharField()
    is_public = serializers.BooleanField()
    is_featured = serializers.BooleanField()
    is_archived = serializers.BooleanField()
    updated_at = serializers.DateTimeField()


class OverviewSerializer(serializers.Serializer):
    members = OverviewMembersSerializer()
    projects = OverviewProjectsSerializer()
    content = OverviewContentSerializer()
    contact_messages = OverviewContactSerializer()
    recent_profiles = OverviewRecentProfileSerializer(many=True)
    recent_projects = OverviewRecentProjectSerializer(many=True)
