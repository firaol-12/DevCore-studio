"""Property test for publishing.

Feature: content-landing-page-management, Property 2: Publish copies the draft

**Validates: Requirements 5.1, 5.8**
"""
from django.core.cache import cache
from hypothesis import given, settings, strategies as st
from hypothesis.extra.django import TestCase

from content.models import AboutSection, HeroSection, Service, SiteSettings, TeamSectionIntro
from content.schemas import validate_publishable
from content.services import publish_section, update_draft

_text = st.text(alphabet="abcdefghijklmnopqrstuvwxyz0123456789 ", min_size=1, max_size=30).filter(
    lambda s: s.strip()
)
_opt = st.one_of(st.just(""), _text)

_drafts = {
    HeroSection: st.fixed_dictionaries(
        {"headline": _text, "subheadline": _opt, "cta_label": _opt}
    ),
    AboutSection: st.fixed_dictionaries(
        {
            "intro": _text,
            "mission": _opt,
            "vision": _opt,
            "values": st.lists(
                st.fixed_dictionaries({"title": _text, "description": _opt}), max_size=3
            ),
        }
    ),
    TeamSectionIntro: st.fixed_dictionaries({"heading": _text, "intro": _opt}),
    Service: st.fixed_dictionaries(
        {"title": _text, "description": _text, "order": st.integers(0, 9999)}
    ),
    SiteSettings: st.fixed_dictionaries(
        {
            "team_name": _text,
            "contact_email": st.builds(lambda u: f"{u}@example.com", st.from_regex(r"[a-z]{1,10}", fullmatch=True)),
            "footer_text": _opt,
        }
    ),
}


class PublishCopiesDraftPropertyTests(TestCase):
    def setUp(self):
        cache.clear()

    def _check(self, model, draft):
        if model is Service:
            obj = model.objects.create()
            pk = obj.pk
        else:
            obj = model.load()
            pk = None
        update_draft(model, obj, draft, None, partial=False)
        row = publish_section(model, pk, None)

        expected = validate_publishable(model.data_serializer, row.draft_data)
        self.assertEqual(row.published_data, expected)
        self.assertEqual(row.state, "published")

        # Publishing again leaves the published copy identical.
        first = row.published_data
        again = publish_section(model, pk or row.pk, None)
        again.refresh_from_db()
        self.assertEqual(again.published_data, first)
        self.assertEqual(again.state, "published")

    @settings(max_examples=25, deadline=None)
    @given(draft=_drafts[HeroSection])
    def test_hero(self, draft):
        self._check(HeroSection, draft)

    @settings(max_examples=25, deadline=None)
    @given(draft=_drafts[AboutSection])
    def test_about(self, draft):
        self._check(AboutSection, draft)

    @settings(max_examples=25, deadline=None)
    @given(draft=_drafts[TeamSectionIntro])
    def test_team_intro(self, draft):
        self._check(TeamSectionIntro, draft)

    @settings(max_examples=25, deadline=None)
    @given(draft=_drafts[Service])
    def test_service(self, draft):
        self._check(Service, draft)

    @settings(max_examples=25, deadline=None)
    @given(draft=_drafts[SiteSettings])
    def test_site_settings(self, draft):
        self._check(SiteSettings, draft)
