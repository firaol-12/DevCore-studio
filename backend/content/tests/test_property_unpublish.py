"""Property test for unpublishing a service.

Feature: content-landing-page-management, Property 9: Unpublish

**Validates: Requirements 6.2, 6.3**
"""
from django.core.cache import cache
from hypothesis import given, settings, strategies as st
from hypothesis.extra.django import TestCase

from content.models import Service
from content.selectors import draft_sections, published_sections
from content.services import publish_section, unpublish_service, update_draft

_text = st.text(alphabet="abcdefghijklmnopqrstuvwxyz0123456789 ", min_size=1, max_size=30).filter(
    lambda s: s.strip()
)
_service = st.fixed_dictionaries(
    {"title": _text, "description": _text, "order": st.integers(0, 9999)}
)


def _make_published(draft):
    obj = Service.objects.create()
    update_draft(Service, obj, draft, None, partial=False)
    return publish_section(Service, obj.pk, None)


class UnpublishPropertyTests(TestCase):
    def setUp(self):
        cache.clear()

    @settings(max_examples=25, deadline=None)
    @given(target=_service, other=_service)
    def test_unpublish_clears_live_copy_and_keeps_draft(self, target, other):
        row = _make_published(target)
        other_row = _make_published(other)
        draft_before = dict(row.draft_data)
        revision_before = row.revision
        self.assertIn(row.pk, [s["id"] for s in published_sections()["services"]])

        unpublish_service(row.pk, None)
        row.refresh_from_db()

        self.assertIsNone(row.published_data)
        self.assertIsNone(row.published_at)
        self.assertIsNone(row.published_by)
        self.assertEqual(row.draft_data, draft_before)
        self.assertEqual(row.revision, revision_before)

        published_ids = [s["id"] for s in published_sections()["services"]]
        draft_ids = [s["id"] for s in draft_sections()["services"]]
        self.assertNotIn(row.pk, published_ids)
        self.assertIn(row.pk, draft_ids)
        # Other services are unaffected.
        self.assertIn(other_row.pk, published_ids)
