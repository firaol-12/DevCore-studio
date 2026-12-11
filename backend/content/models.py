import copy
import uuid
from pathlib import Path

import django
from django.conf import settings
from django.core.validators import FileExtensionValidator
from django.db import IntegrityError, models, transaction
from django.db.models import ProtectedError

from profiles.validators import ALLOWED_EXTENSIONS

from .schemas import AboutData, HeroData, ServiceData, SiteSettingsData, TeamSectionData
from .validators import validate_logo


def content_logo_path(instance, filename):
    # Random name: avoids collisions and never echoes the client's file name.
    return f"content/logos/{uuid.uuid4().hex}{Path(filename).suffix.lower()}"


class PublishableContent(models.Model):
    """Abstract base: one JSON document with a draft copy and a published copy."""

    class State(models.TextChoices):
        UNPUBLISHED = "unpublished"  # published_data is NULL
        PUBLISHED = "published"  # live copy equals draft
        MODIFIED = "modified"  # live copy exists, draft differs

    draft_data = models.JSONField(default=dict, blank=True)
    published_data = models.JSONField(null=True, blank=True)  # NULL = never published / unpublished
    revision = models.PositiveIntegerField(default=1)  # +1 on every draft write
    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+"
    )
    published_at = models.DateTimeField(null=True, blank=True)
    published_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+"
    )

    class Meta:
        abstract = True

    def snapshot(self) -> dict:
        """Everything that is compared and copied by publish."""
        return {"data": copy.deepcopy(self.draft_data)}

    def published_snapshot(self) -> dict | None:
        """The live counterpart of snapshot(); None when not published."""
        if self.published_data is None:
            return None
        return {"data": copy.deepcopy(self.published_data)}

    @property
    def state(self) -> str:
        if self.published_data is None:
            return self.State.UNPUBLISHED.value
        if self.snapshot() == self.published_snapshot():
            return self.State.PUBLISHED.value
        return self.State.MODIFIED.value


_CHECK_KW = "condition" if django.VERSION >= (5, 1) else "check"


class SingletonContent(PublishableContent):
    singleton_key = models.PositiveSmallIntegerField(default=1, unique=True, editable=False)

    class Meta:
        abstract = True
        constraints = [
            models.CheckConstraint(
                name="%(app_label)s_%(class)s_singleton",
                **{_CHECK_KW: models.Q(singleton_key=1)},
            )
        ]

    @classmethod
    def load(cls, *, for_update: bool = False):
        """Return the single row, creating it on first use (safe under concurrent calls)."""
        manager = cls.objects.select_for_update() if for_update else cls.objects
        try:
            return manager.get(singleton_key=1)
        except cls.DoesNotExist:
            pass
        try:
            with transaction.atomic():
                cls.objects.create(singleton_key=1)
        except IntegrityError:
            pass  # another request created it first
        return manager.get(singleton_key=1)

    def delete(self, *args, **kwargs):
        raise ProtectedError("Singleton content cannot be deleted.", {self})


class SiteSettings(SingletonContent):
    draft_logo = models.ImageField(
        upload_to=content_logo_path,
        blank=True,
        null=True,
        validators=[FileExtensionValidator(ALLOWED_EXTENSIONS), validate_logo],
    )
    published_logo = models.ImageField(upload_to=content_logo_path, blank=True, null=True)

    data_serializer = SiteSettingsData

    class Meta(SingletonContent.Meta):
        verbose_name_plural = "site settings"

    def snapshot(self) -> dict:
        return {
            "data": copy.deepcopy(self.draft_data),
            "logo": self.draft_logo.name or None,
        }

    def published_snapshot(self) -> dict | None:
        if self.published_data is None:
            return None
        return {
            "data": copy.deepcopy(self.published_data),
            "logo": self.published_logo.name or None,
        }


class HeroSection(SingletonContent):
    data_serializer = HeroData

    class Meta(SingletonContent.Meta):
        pass


class AboutSection(SingletonContent):
    data_serializer = AboutData

    class Meta(SingletonContent.Meta):
        pass


class TeamSectionIntro(SingletonContent):
    data_serializer = TeamSectionData

    class Meta(SingletonContent.Meta):
        pass


class Service(PublishableContent):
    data_serializer = ServiceData

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["id"]  # display order is applied from JSON "order"
        indexes = [models.Index(fields=["published_at"])]


class ContactMessage(models.Model):
    class Notification(models.TextChoices):
        PENDING = "pending"
        SENT = "sent"
        FAILED = "failed"
        SKIPPED = "skipped"

    name = models.CharField(max_length=100)
    email = models.EmailField(max_length=254)
    subject = models.CharField(max_length=150, blank=True)
    message = models.TextField(max_length=5000)
    service = models.ForeignKey(
        Service, null=True, blank=True, on_delete=models.SET_NULL, related_name="contact_messages"
    )
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.CharField(max_length=255, blank=True)
    is_read = models.BooleanField(default=False)
    notification_status = models.CharField(
        max_length=10, choices=Notification.choices, default=Notification.PENDING
    )
    notification_error = models.CharField(max_length=255, blank=True)
    notified_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]
        indexes = [
            models.Index(fields=["created_at"]),
            models.Index(fields=["notification_status"]),
        ]
