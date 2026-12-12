"""JSON schemas of the content sections, expressed as strict DRF serializers.

These classes validate every draft write and act as the public allow-list.
This module must not import ``content.models`` (models bind to these classes).
"""
import json

from rest_framework import serializers

from .validators import CtaUrlField, PlainTextField, TechnologyNames, validate_http_url

SOCIAL_PLATFORMS = ["github", "linkedin", "twitter", "facebook", "instagram", "youtube", "other"]

MAX_SERVICES = 50
MAX_DRAFT_BYTES = 20_000


class StrictSerializer(serializers.Serializer):
    """Rejects keys that are not declared fields (DRF ignores them by default)."""

    def to_internal_value(self, data):
        if not isinstance(data, dict):
            raise serializers.ValidationError(
                {"non_field_errors": ["Invalid data. Expected a dictionary."]}
            )
        unknown = set(data) - set(self.fields)
        if unknown:
            raise serializers.ValidationError({k: "Unknown field." for k in sorted(unknown)})
        return super().to_internal_value(data)


class SocialLinkItem(StrictSerializer):
    platform = serializers.ChoiceField(choices=SOCIAL_PLATFORMS)
    url = serializers.URLField(max_length=500, validators=[validate_http_url])


class SiteSettingsData(StrictSerializer):
    team_name = PlainTextField(max_length=100, allow_blank=True, default="")
    contact_email = serializers.EmailField(allow_blank=True, default="")
    phone = serializers.RegexField(r"^[0-9+()\-.\s]{3,30}$", allow_blank=True, default="")
    social_links = SocialLinkItem(many=True, max_length=10, required=False, default=list)
    footer_text = PlainTextField(max_length=300, allow_blank=True, default="")


class HeroData(StrictSerializer):
    headline = PlainTextField(max_length=120, allow_blank=True, default="")
    subheadline = PlainTextField(max_length=300, allow_blank=True, default="")
    cta_label = PlainTextField(max_length=40, allow_blank=True, default="")
    cta_url = CtaUrlField(max_length=500, allow_blank=True, default="")


class ValueItem(StrictSerializer):
    title = PlainTextField(max_length=80)
    description = PlainTextField(max_length=300, allow_blank=True, default="")


class AboutData(StrictSerializer):
    intro = PlainTextField(
        max_length=2000, allow_blank=True, allow_newlines=True, default="",
        style={"base_template": "textarea.html"},
    )
    mission = PlainTextField(max_length=1000, allow_blank=True, allow_newlines=True, default="")
    vision = PlainTextField(max_length=1000, allow_blank=True, allow_newlines=True, default="")
    values = ValueItem(many=True, max_length=12, required=False, default=list)


class ServiceData(StrictSerializer):
    title = PlainTextField(max_length=100, allow_blank=True, default="")
    description = PlainTextField(max_length=1000, allow_blank=True, allow_newlines=True, default="")
    technologies = TechnologyNames(max_length=20, required=False, default=list)
    order = serializers.IntegerField(min_value=0, max_value=9999, default=0)


class TeamSectionData(StrictSerializer):
    heading = PlainTextField(max_length=100, allow_blank=True, default="")
    intro = PlainTextField(max_length=500, allow_blank=True, allow_newlines=True, default="")


REQUIRED_TO_PUBLISH = {
    SiteSettingsData: ["team_name", "contact_email"],
    HeroData: ["headline"],
    AboutData: ["intro"],
    ServiceData: ["title", "description"],
    TeamSectionData: ["heading"],
}


def _plain(value):
    """Convert DRF's OrderedDict/ReturnList results to plain dicts and lists."""
    if isinstance(value, dict):
        return {k: _plain(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [_plain(v) for v in value]
    return value


def validate_shape(serializer_cls, data) -> dict:
    """Strictly validate ``data`` against the section schema; return the cleaned plain dict.

    Blank values are allowed (drafts may be incomplete). Raises DRF ValidationError.
    """
    serializer = serializer_cls(data=data)
    serializer.is_valid(raise_exception=True)
    cleaned = _plain(serializer.validated_data)
    if len(json.dumps(cleaned)) > MAX_DRAFT_BYTES:
        raise serializers.ValidationError({"detail": "Content is too large."})
    return cleaned


def validate_publishable(serializer_cls, data) -> dict:
    """validate_shape() plus: every REQUIRED_TO_PUBLISH field must be non-blank."""
    cleaned = validate_shape(serializer_cls, data)
    errors = {
        field: ["This field is required to publish."]
        for field in REQUIRED_TO_PUBLISH.get(serializer_cls, [])
        if not str(cleaned.get(field, "")).strip()
    }
    if errors:
        raise serializers.ValidationError(errors)
    return cleaned
