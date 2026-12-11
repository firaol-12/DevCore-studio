from urllib.parse import urlparse

from django.core.validators import FileExtensionValidator
from django.db import transaction
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from profiles.models import MemberProfile
from profiles.validators import ALLOWED_EXTENSIONS, validate_profile_photo

from .models import Project, ProjectImage, Technology

MAX_TECHNOLOGIES = 30
MAX_IMAGES_PER_PROJECT = 10


def _check_http_url(value):
    if value and urlparse(value).scheme not in ("http", "https"):
        raise serializers.ValidationError("Only http and https URLs are allowed.")
    return value


class TechnologyListField(serializers.ListField):
    """A list of technology names backed by the Technology M2M."""

    child = serializers.CharField(max_length=50)

    def get_attribute(self, instance):
        return [t.name for t in instance.technologies.all()]

    def to_internal_value(self, data):
        names = super().to_internal_value(data)
        unique = {}
        for name in names:
            name = name.strip()
            if name:
                unique.setdefault(name.lower(), name)
        return list(unique.values())


class ProjectImageSerializer(serializers.ModelSerializer):
    image = serializers.ImageField(
        validators=[FileExtensionValidator(ALLOWED_EXTENSIONS), validate_profile_photo]
    )

    class Meta:
        model = ProjectImage
        fields = ["id", "image", "order"]
        read_only_fields = ["id"]


class ProjectImageUpdateSerializer(serializers.ModelSerializer):
    """Images are replaced by re-uploading; only the order can change."""

    class Meta:
        model = ProjectImage
        fields = ["id", "image", "order"]
        read_only_fields = ["id", "image"]


class ProjectSerializer(serializers.ModelSerializer):
    """Authenticated read/write view.

    Visibility flags are read-only here: they change only through the
    publish / archive / feature actions, which are permission-checked.
    """

    technologies = TechnologyListField(required=False, max_length=MAX_TECHNOLOGIES)
    contributors = serializers.PrimaryKeyRelatedField(
        many=True, queryset=MemberProfile.objects.all(), required=False
    )
    images = ProjectImageSerializer(many=True, read_only=True)

    class Meta:
        model = Project
        fields = [
            "id", "title", "slug", "type", "short_description", "description", "status",
            "demo_url", "repo_url", "is_public", "is_featured", "is_archived",
            "created_by", "created_at", "updated_at", "technologies", "contributors",
            "images",
        ]
        read_only_fields = [
            "id", "slug", "is_public", "is_featured", "is_archived",
            "created_by", "created_at", "updated_at",
        ]

    def validate_demo_url(self, value):
        return _check_http_url(value)

    def validate_repo_url(self, value):
        return _check_http_url(value)

    @staticmethod
    def _technology(name):
        tech = Technology.objects.filter(name__iexact=name).first()
        return tech or Technology.objects.get_or_create(name=name)[0]

    @transaction.atomic
    def create(self, validated_data):
        technologies = validated_data.pop("technologies", [])
        project = super().create(validated_data)
        project.technologies.set([self._technology(n) for n in technologies])
        return project

    @transaction.atomic
    def update(self, instance, validated_data):
        technologies = validated_data.pop("technologies", None)
        instance = super().update(instance, validated_data)
        if technologies is not None:
            instance.technologies.set([self._technology(n) for n in technologies])
        return instance


# Public serializers: explicit allow-lists. Never expose created_by or the
# visibility flags other than is_featured. -----------------------------------
class PublicContributorSerializer(serializers.ModelSerializer):
    class Meta:
        model = MemberProfile
        fields = ["slug", "full_name", "title", "photo"]
        read_only_fields = fields


class PublicProjectImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProjectImage
        fields = ["image", "order"]
        read_only_fields = fields


class _CoverImageMixin(serializers.Serializer):
    cover_image = serializers.SerializerMethodField()

    @extend_schema_field(serializers.URLField(allow_null=True))
    def get_cover_image(self, obj):
        images = list(obj.images.all())  # uses the prefetch cache, ordered
        if not images:
            return None
        url = images[0].image.url
        request = self.context.get("request")
        return request.build_absolute_uri(url) if request else url


class PublicProjectListSerializer(_CoverImageMixin, serializers.ModelSerializer):
    technologies = serializers.SlugRelatedField(many=True, read_only=True, slug_field="name")

    class Meta:
        model = Project
        fields = [
            "slug", "title", "type", "short_description", "status", "is_featured",
            "cover_image", "technologies",
        ]
        read_only_fields = fields


class PublicProjectDetailSerializer(PublicProjectListSerializer):
    images = PublicProjectImageSerializer(many=True, read_only=True)
    contributors = PublicContributorSerializer(
        many=True, read_only=True, source="public_contributors"
    )

    class Meta(PublicProjectListSerializer.Meta):
        fields = PublicProjectListSerializer.Meta.fields + [
            "description", "demo_url", "repo_url", "images", "contributors",
            "created_at", "updated_at",
        ]
        read_only_fields = fields
