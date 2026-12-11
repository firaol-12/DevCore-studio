"""Property test for draft revisions.

Feature: content-landing-page-management, Property 12: Revision

**Validates: Requirements 3.2, 3.13, 5.4**
"""
from django.core.cache import cache
from django.contrib.auth import get_user_model
from hypothesis import given, settings, strategies as st
from hypothesis.extra.django import TestCase

from content import services
from content.models import HeroSection

_text = st.text(
    alphabet=st.characters(whitelist_categories=("L", "N"), max_codepoint=0x024F),
    min_size=1,
    max_size=20,
)
_writes = st.lists(
    st.tuples(st.sampled_from(["headline", "cta_label"]), _text, st.booleans()),
    min_size=1,
    max_size=6,
)


class RevisionPropertyTests(TestCase):
    def setUp(self):
        cache.clear()

    def _fresh(self):
        user = get_user_model().objects.create_user(
            email="rev@example.com", password="pw-12345-xyz"
        )
        HeroSection.objects.all().delete()
        return user, HeroSection.load()

    @settings(max_examples=30, deadline=None)
    @given(writes=_writes)
    def test_each_successful_draft_write_increments_revision_by_one(self, writes):
        # Feature: content-landing-page-management, Property 12: Revision
        user, hero = self._fresh()
        try:
            expected = hero.revision
            for field, value, partial in writes:
                row = services.update_draft(
                    HeroSection, hero, {field: value}, user, partial=partial
                )
                expected += 1
                self.assertEqual(row.revision, expected)
                hero.refresh_from_db()
                self.assertEqual(hero.revision, expected)
        finally:
            user.delete()

    @settings(max_examples=30, deadline=None)
    @given(writes=_writes, offset=st.integers(min_value=1, max_value=5), newer=st.booleans())
    def test_stale_revision_conflicts_and_changes_nothing(self, writes, offset, newer):
        # Feature: content-landing-page-management, Property 12: Revision
        user, hero = self._fresh()
        try:
            for field, value, _ in writes:
                services.update_draft(HeroSection, hero, {field: value}, user, partial=True)
            hero.refresh_from_db()
            current = hero.revision
            stale = current + offset if newer else max(current - offset, 0)
            if stale == current:
                stale = current + 1
            before = (hero.draft_data, hero.published_data, hero.revision, hero.published_at)

            with self.assertRaises(services.RevisionConflict) as ctx:
                services.publish_section(
                    HeroSection, hero.pk, user, expected_revision=stale
                )
            self.assertEqual(ctx.exception.current, current)

            with self.assertRaises(services.RevisionConflict):
                services.update_draft(
                    HeroSection, hero, {"headline": "zzz"}, user,
                    partial=True, expected_revision=stale,
                )

            hero.refresh_from_db()
            after = (hero.draft_data, hero.published_data, hero.revision, hero.published_at)
            self.assertEqual(before, after)
            self.assertIsNone(hero.published_data)
        finally:
            user.delete()
