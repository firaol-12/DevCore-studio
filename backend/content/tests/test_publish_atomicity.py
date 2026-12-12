"""Property 3: Publish is atomic. **Validates: Requirements 5.3, 5.4, 5.6**

A failed publish (incomplete draft, stale revision, or a save error) leaves the
row unchanged and does not invalidate the home cache.
"""
from unittest import mock

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import TestCase
from rest_framework.exceptions import ValidationError

from content import services
from content.models import HeroSection, SiteSettings

SENTINEL = {"sentinel": 1}


class PublishAtomicityTests(TestCase):
    def setUp(self):
        cache.clear()
        self.user = get_user_model().objects.create_user(
            email="atomic@example.com", password="pw-12345-xyz"
        )
        cache.set(services.HOME_CACHE_KEY, SENTINEL, 600)

    def tearDown(self):
        cache.delete(services.HOME_CACHE_KEY)

    def _row_state(self, model, pk):
        row = model.objects.get(pk=pk)
        return (
            row.draft_data,
            row.published_data,
            row.revision,
            row.published_at,
            row.published_by_id,
            row.updated_at,
        )

    def _assert_unchanged_and_cache_kept(self, model, pk, before):
        self.assertEqual(self._row_state(model, pk), before)
        self.assertEqual(cache.get(services.HOME_CACHE_KEY), SENTINEL)

    def _complete_hero(self):
        hero = HeroSection.load()
        services.update_draft(HeroSection, hero, {"headline": "Hi"}, self.user, partial=True)
        cache.set(services.HOME_CACHE_KEY, SENTINEL, 600)
        return HeroSection.objects.get(pk=hero.pk)

    def test_incomplete_draft_changes_nothing(self):
        hero = HeroSection.load()
        before = self._row_state(HeroSection, hero.pk)
        with self.captureOnCommitCallbacks(execute=True) as callbacks:
            with self.assertRaises(ValidationError):
                services.publish_section(HeroSection, hero.pk, self.user)
        self.assertEqual(callbacks, [])
        self._assert_unchanged_and_cache_kept(HeroSection, hero.pk, before)
        self.assertIsNone(HeroSection.objects.get(pk=hero.pk).published_data)

    def test_incomplete_site_settings_changes_nothing(self):
        site = SiteSettings.load()
        before = self._row_state(SiteSettings, site.pk)
        with self.captureOnCommitCallbacks(execute=True):
            with self.assertRaises(ValidationError):
                services.publish_section(SiteSettings, site.pk, self.user)
        self._assert_unchanged_and_cache_kept(SiteSettings, site.pk, before)

    def test_stale_revision_changes_nothing(self):
        hero = self._complete_hero()
        before = self._row_state(HeroSection, hero.pk)
        with self.captureOnCommitCallbacks(execute=True) as callbacks:
            with self.assertRaises(services.RevisionConflict) as ctx:
                services.publish_section(
                    HeroSection, hero.pk, self.user, expected_revision=hero.revision - 1
                )
        self.assertEqual(ctx.exception.current, hero.revision)
        self.assertEqual(callbacks, [])
        self._assert_unchanged_and_cache_kept(HeroSection, hero.pk, before)

    def test_save_error_rolls_back_and_keeps_cache(self):
        hero = self._complete_hero()
        before = self._row_state(HeroSection, hero.pk)
        with mock.patch.object(HeroSection, "save", side_effect=RuntimeError("db down")):
            with self.captureOnCommitCallbacks(execute=True) as callbacks:
                with self.assertRaises(RuntimeError):
                    services.publish_section(HeroSection, hero.pk, self.user)
        self.assertEqual(callbacks, [])
        self._assert_unchanged_and_cache_kept(HeroSection, hero.pk, before)
        self.assertIsNone(HeroSection.objects.get(pk=hero.pk).published_data)

    def test_failure_after_in_memory_mutation_is_not_persisted(self):
        """save() fails after publish_section set the in-memory fields; nothing is stored."""
        hero = self._complete_hero()
        before = self._row_state(HeroSection, hero.pk)

        def failing_save(self_row, *args, **kwargs):
            # The service has already assigned published_data on this instance.
            assert self_row.published_data is not None
            raise RuntimeError("boom")

        with mock.patch.object(HeroSection, "save", failing_save):
            with self.assertRaises(RuntimeError):
                services.publish_section(HeroSection, hero.pk, self.user)
        self._assert_unchanged_and_cache_kept(HeroSection, hero.pk, before)

    def test_successful_publish_still_invalidates_cache(self):
        hero = self._complete_hero()
        with self.captureOnCommitCallbacks(execute=True):
            services.publish_section(
                HeroSection, hero.pk, self.user, expected_revision=hero.revision
            )
        self.assertIsNone(cache.get(services.HOME_CACHE_KEY))
        self.assertEqual(HeroSection.objects.get(pk=hero.pk).state, "published")
