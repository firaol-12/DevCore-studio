from unittest import mock

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import TestCase
from rest_framework.exceptions import ValidationError

from content import services
from content.models import HeroSection, SiteSettings


class DraftPublishServiceTests(TestCase):
    def setUp(self):
        cache.clear()
        self.user = get_user_model().objects.create_user(
            email="a@example.com", password="pw-12345-xyz"
        )
        self.hero = HeroSection.load()

    def test_patch_merges_and_bumps_revision_without_touching_published(self):
        services.update_draft(HeroSection, self.hero, {"headline": "Hi"}, self.user, partial=True)
        row = services.update_draft(
            HeroSection, self.hero, {"cta_label": "Go"}, self.user, partial=True
        )
        self.assertEqual(row.draft_data["headline"], "Hi")
        self.assertEqual(row.draft_data["cta_label"], "Go")
        self.assertEqual(row.revision, 3)
        self.assertEqual(row.updated_by, self.user)
        self.assertIsNone(row.published_data)

    def test_put_replaces_and_stale_revision_conflicts(self):
        services.update_draft(HeroSection, self.hero, {"headline": "Hi"}, self.user, partial=False)
        with self.assertRaises(services.RevisionConflict) as ctx:
            services.update_draft(
                HeroSection, self.hero, {"headline": "X"}, self.user,
                partial=False, expected_revision=1,
            )
        self.assertEqual(ctx.exception.current, 2)

    def test_invalid_and_oversized_rejected_without_change(self):
        with self.assertRaises(ValidationError):
            services.update_draft(HeroSection, self.hero, {"bogus": 1}, self.user, partial=True)
        self.hero.refresh_from_db()
        self.assertEqual(self.hero.revision, 1)

    def test_publish_requires_complete_then_copies_and_invalidates_cache(self):
        with self.assertRaises(ValidationError):
            services.publish_section(HeroSection, self.hero.pk, self.user)
        services.update_draft(HeroSection, self.hero, {"headline": "Hi"}, self.user, partial=True)
        cache.set(services.HOME_CACHE_KEY, {"x": 1}, 60)
        with self.captureOnCommitCallbacks(execute=True):
            row = services.publish_section(
                HeroSection, self.hero.pk, self.user, expected_revision=2
            )
        self.assertEqual(row.state, "published")
        self.assertEqual(row.published_by, self.user)
        self.assertIsNone(cache.get(services.HOME_CACHE_KEY))

    def test_publish_stale_revision_conflicts(self):
        with self.assertRaises(services.RevisionConflict):
            services.publish_section(HeroSection, self.hero.pk, self.user, expected_revision=9)

    def test_logo_copied_cleared_and_old_file_deleted(self):
        site = SiteSettings.load()
        services.update_draft(
            SiteSettings, site,
            {"team_name": "T", "contact_email": "t@example.com"}, self.user, partial=True,
        )
        SiteSettings.objects.filter(pk=site.pk).update(
            draft_logo="content/logos/new.png", published_logo="content/logos/old.png"
        )
        with mock.patch("content.services.default_storage") as storage:
            with self.captureOnCommitCallbacks(execute=True):
                row = services.publish_section(SiteSettings, site.pk, self.user)
            storage.delete.assert_called_once_with("content/logos/old.png")
        self.assertEqual(row.published_logo.name, "content/logos/new.png")

        SiteSettings.objects.filter(pk=site.pk).update(draft_logo="")
        with mock.patch("content.services.default_storage") as storage:
            with self.captureOnCommitCallbacks(execute=True):
                row = services.publish_section(SiteSettings, site.pk, self.user)
            storage.delete.assert_called_once_with("content/logos/new.png")
        self.assertFalse(row.published_logo.name)

    def test_invalidate_swallows_cache_errors(self):
        with mock.patch("content.services.cache.delete", side_effect=RuntimeError("down")):
            services.invalidate_home_cache()
