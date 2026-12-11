"""Property test for computed content state.

Feature: content-landing-page-management, Property 16: Computed state

**Validates: Requirements 2.5, 2.6, 2.7**
"""
from django.test import SimpleTestCase
from hypothesis import given, settings, strategies as st

from content.models import AboutSection, HeroSection, Service, SiteSettings, TeamSectionIntro

_json = st.recursive(
    st.none() | st.booleans() | st.integers() | st.text(max_size=10),
    lambda children: st.lists(children, max_size=3)
    | st.dictionaries(st.text(max_size=5), children, max_size=3),
    max_leaves=8,
)
_data = st.dictionaries(st.text(max_size=5), _json, max_size=4)
_published = st.one_of(st.none(), _data)
_logo = st.one_of(st.none(), st.sampled_from(["", "content/logos/a.png", "content/logos/b.png"]))
_plain_models = st.sampled_from([HeroSection, AboutSection, TeamSectionIntro, Service])


def _expected(draft_snapshot, published_snapshot):
    if published_snapshot is None:
        return "unpublished"
    return "published" if draft_snapshot == published_snapshot else "modified"


class ComputedStatePropertyTests(SimpleTestCase):
    @settings(max_examples=50, deadline=None)
    @given(model=_plain_models, draft=_data, published=_published)
    def test_state_for_plain_content(self, model, draft, published):
        # Feature: content-landing-page-management, Property 16: Computed state
        obj = model(draft_data=draft, published_data=published)
        expected = _expected(
            {"data": draft}, None if published is None else {"data": published}
        )
        self.assertEqual(obj.state, expected)

    @settings(max_examples=50, deadline=None)
    @given(draft=_data, data=st.data())
    def test_equal_published_copy_is_published(self, draft, data):
        # Feature: content-landing-page-management, Property 16: Computed state
        import copy

        obj = Service(draft_data=draft, published_data=copy.deepcopy(draft))
        self.assertEqual(obj.state, "published")

    @settings(max_examples=50, deadline=None)
    @given(
        draft=_data,
        published=_published,
        draft_logo=_logo,
        published_logo=_logo,
    )
    def test_state_for_site_settings_includes_logo(
        self, draft, published, draft_logo, published_logo
    ):
        # Feature: content-landing-page-management, Property 16: Computed state
        obj = SiteSettings(
            draft_data=draft,
            published_data=published,
            draft_logo=draft_logo or "",
            published_logo=published_logo or "",
        )
        expected = _expected(
            {"data": draft, "logo": draft_logo or None},
            None
            if published is None
            else {"data": published, "logo": published_logo or None},
        )
        self.assertEqual(obj.state, expected)
