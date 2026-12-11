import uuid
from pathlib import Path

from django.conf import settings
from django.core.validators import FileExtensionValidator
from django.db import models
from django.utils.text import slugify

from .validators import ALLOWED_EXTENSIONS, validate_profile_photo


def profile_photo_path(instance, filename):
    # Random name: avoids collisions and never echoes the client's file name.
    return f"profiles/photos/{uuid.uuid4().hex}{Path(filename).suffix.lower()}"


class Skill(models.Model):
    name = models.CharField(max_length=50, unique=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class MemberProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="profile"
    )
    full_name = models.CharField(max_length=150)
    slug = models.SlugField(max_length=170, unique=True, editable=False)
    title = models.CharField(max_length=100, blank=True)
    bio = models.TextField(blank=True)
    photo = models.ImageField(
        upload_to=profile_photo_path,
        blank=True,
        null=True,
        validators=[FileExtensionValidator(ALLOWED_EXTENSIONS), validate_profile_photo],
    )
    display_order = models.PositiveIntegerField(default=0)
    is_public = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)
    skills = models.ManyToManyField(Skill, blank=True, related_name="profiles")

    class Meta:
        ordering = ["display_order", "full_name", "id"]

    def __str__(self):
        return self.full_name or self.user.email

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = self._unique_slug()
        super().save(*args, **kwargs)

    def _unique_slug(self):
        base = slugify(self.full_name)[:150] or "member"
        candidate, n = base, 2
        while MemberProfile.objects.filter(slug=candidate).exists():
            candidate = f"{base}-{n}"
            n += 1
        return candidate

    @classmethod
    def for_user(cls, user):
        profile, _ = cls.objects.get_or_create(
            user=user, defaults={"full_name": user.full_name}
        )
        return profile


class SocialLink(models.Model):
    class Platform(models.TextChoices):
        GITHUB = "github", "GitHub"
        LINKEDIN = "linkedin", "LinkedIn"
        PORTFOLIO = "portfolio", "Portfolio"
        TWITTER = "twitter", "Twitter / X"
        OTHER = "other", "Other"

    profile = models.ForeignKey(
        MemberProfile, on_delete=models.CASCADE, related_name="social_links"
    )
    platform = models.CharField(max_length=20, choices=Platform.choices)
    url = models.URLField(max_length=500)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return f"{self.profile_id}:{self.platform}"
