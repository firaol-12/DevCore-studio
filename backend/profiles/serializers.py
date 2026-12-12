from urllib.parse import urlparse

from django.core.validators import FileExtensionValidator
from django.db import transaction
from rest_framework import serializers

from projects.serializers import PublicProjectListSerializer

from .validators import ALLOWED_EXTENSIONS, validate_profile_photo
from .models import MemberProfile, Skill, SocialLink

MAX_SKILLS = 30
MAX_SOCIAL_LINKS = 10


class SocialLinkSerializer(serializers.ModelSerializer):
    class Meta:
        model = SocialLink
        fields = ["platform", "url"]

    def validate_url(self, value):
        if urlparse(value).scheme not in ("http", "https"):
            raise serializers.ValidationError("Only http and https URLs are allowed.")
        return value


class SkillListField(serializers.ListField):
    """A list of skill names. Reads from and writes to the profile's M2M."""

    child = serializers.CharField(max_length=50)

    def get_attribute(self, instance):
        return [skill.name for skill in instance.skills.all()]

    def to_internal_value(self, data):
        names = super().to_internal_value(data)
        unique = {}
        for name in names:
            name = name.strip()
            if name:
                unique.setdefault(name.lower(), name)
        return list(unique.values())


class MemberProfileSerializer(serializers.ModelSerializer):
    """The profile as its owner sees and edits it. ``display_order`` is read-only."""

    skills = SkillListField(required=False, max_length=MAX_SKILLS)
    social_links = SocialLinkSerializer(many=True, required=False)
    photo = serializers.ImageField(
        required=False,
        allow_null=True,
        validators=[
            FileExtensionValidator(ALLOWED_EXTENSIONS),
            validate_profile_photo,
        ],
    )

    class Meta:
        model = MemberProfile
        fields = [
            "id", "slug", "full_name", "title", "bio", "photo", "display_order",
            "is_public", "skills", "social_links", "updated_at",
        ]
        read_only_fields = ["id", "slug", "display_order", "updated_at"]

    def validate_social_links(self, value):
        if len(value) > MAX_SOCIAL_LINKS:
            raise serializers.ValidationError(
                f"At most {MAX_SOCIAL_LINKS} links are allowed."
            )
        return value

    def validate_bio(self, value):
        if len(value) > 2000:
            raise serializers.ValidationError("Bio must be at most 2000 characters.")
        return value

    @staticmethod
    def _skill(name):
        skill = Skill.objects.filter(name__iexact=name).first()
        return skill or Skill.objects.get_or_create(name=name)[0]

    @transaction.atomic
    def update(self, instance, validated_data):
        skills = validated_data.pop("skills", None)
        links = validated_data.pop("social_links", None)
        instance = super().update(instance, validated_data)
        if skills is not None:
            instance.skills.set([self._skill(name) for name in skills])
        if links is not None:
            instance.social_links.all().delete()
            SocialLink.objects.bulk_create(
                [SocialLink(profile=instance, **link) for link in links]
            )
        return instance


class AdminProfileSerializer(MemberProfileSerializer):
    """Same as the owner view, but ``display_order`` is writable (admin use)."""

    class Meta(MemberProfileSerializer.Meta):
        read_only_fields = ["id", "slug", "updated_at"]


class MemberDirectorySerializer(AdminProfileSerializer):
    """Internal (authenticated) view: profile plus account details."""

    user_id = serializers.IntegerField(read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)
    role = serializers.CharField(source="user.role", read_only=True)
    is_active = serializers.BooleanField(source="user.is_active", read_only=True)

    class Meta(AdminProfileSerializer.Meta):
        fields = AdminProfileSerializer.Meta.fields + [
            "user_id", "email", "role", "is_active",
        ]


# Public serializers: explicit allow-lists. Never add account fields here. ------
class PublicSocialLinkSerializer(serializers.ModelSerializer):
    class Meta:
        model = SocialLink
        fields = ["platform", "url"]


class PublicTeamListSerializer(serializers.ModelSerializer):
    class Meta:
        model = MemberProfile
        fields = ["slug", "full_name", "title", "photo"]
        read_only_fields = fields


class PublicTeamDetailSerializer(serializers.ModelSerializer):
    skills = serializers.SlugRelatedField(many=True, read_only=True, slug_field="name")
    social_links = PublicSocialLinkSerializer(many=True, read_only=True)
    # Set by the view's Prefetch(to_attr="public_projects"): published, unarchived only.
    projects = PublicProjectListSerializer(many=True, read_only=True, source="public_projects")

    class Meta:
        model = MemberProfile
        fields = [
            "slug", "full_name", "title", "bio", "photo", "skills", "social_links", "projects",
        ]
        read_only_fields = fields
