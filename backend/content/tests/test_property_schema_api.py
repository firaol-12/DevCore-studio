"""Property test for schema rejection through the admin API.

Feature: content-landing-page-management, Property 8: Schema

**Validates: Requirements 3.5, 3.6, 3.7, 3.9, 3.10, 3.11**

Unknown keys, over-bound values, non-http(s) URLs, control characters and oversize
drafts are rejected with 400 and leave the draft unchanged; HTML tags are stripped
from accepted writes.
"""
from django.contrib.auth import get_user_model
from django.core.cache import cache
from hypothesis import given, settings, strategies as st
from hypothesis.extra.django import TestCase
from rest_framework.test import APIClient

from content.models import Service

PREFIX = "/api/admin/content/"

# (url, single-line text field, its max length)
SINGLETONS = [
    ("site-settings/", "team_name", 100),
    ("site-settings/", "footer_text", 300),
    ("hero/", "headline", 120),
    ("hero/", "subheadline", 300),
    ("hero/", "cta_label", 40),
    ("about/", "intro", 2000),
    ("about/", "mission", 1000),
    ("team-section/", "heading", 100),
    ("team-section/", "intro", 500),
]
NEWLINE_FIELDS = {("about/", "intro"), ("about/", "mission"), ("team-section/", "intro")}

_safe_text = st.text(alphabet="abcdefghijklmnopqrstuvwxyz0123456789 ", min_size=1, max_size=20)
_singleton = st.sampled_from(SINGLETONS)
_unknown_key = st.text(alphabet="abcdefghijklmnopqrstuvwxyz_", min_size=1, max_size=15).filter(
    lambda k: k not in {
        "team_name", "contact_email", "phone", "social_links", "footer_text", "headline",
        "subheadline", "cta_label", "cta_url", "intro", "mission", "vision", "values",
        "heading", "title", "description", "technologies", "order", "expected_revision",
    }
)
_bad_schemes = st.sampled_from(
    ["javascript:alert(1)", "data:text/html,x", "ftp://example.com/a", "file:///etc/passwd",
     "vbscript:x", "//evil.example.com", "mailto:a@b.co", "example.com/path"]
)
_control_chars = st.sampled_from(
    [chr(c) for c in list(range(0, 9)) + [11, 12] + list(range(14, 32)) + list(range(127, 160))]
)
_tag_names = st.sampled_from(["b", "i", "script", "div", "span", "a href='x'", "img src=x"])


class SchemaApiPropertyTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.user = get_user_model().objects.create_user(
            email="schema-api@example.com", password="pw-12345-xyz"
        )

    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    # helpers ------------------------------------------------------------------

    def _snapshot(self, url):
        body = self.client.get(PREFIX + url).json()
        return body["draft"], body["revision"], body["state"]

    def _assert_rejected(self, method, url, payload):
        before = self._snapshot(url)
        resp = getattr(self.client, method)(PREFIX + url, payload, format="json")
        self.assertEqual(resp.status_code, 400, resp.content)
        self.assertEqual(self._snapshot(url), before)

    def _service_url(self):
        resp = self.client.post(PREFIX + "services/", {"title": "Base"}, format="json")
        self.assertEqual(resp.status_code, 201, resp.content)
        return f"services/{resp.json()['id']}/"

    # properties ---------------------------------------------------------------

    @settings(max_examples=25, deadline=None)
    @given(target=_singleton, key=_unknown_key, value=_safe_text, method=st.sampled_from(["put", "patch"]))
    def test_unknown_keys_rejected(self, target, key, value, method):
        # Feature: content-landing-page-management, Property 8: Schema
        url, field, _ = target
        self._assert_rejected(method, url, {field: "ok", key: value})

    @settings(max_examples=25, deadline=None)
    @given(target=_singleton, extra=st.integers(min_value=1, max_value=50))
    def test_over_bound_values_rejected(self, target, extra):
        # Feature: content-landing-page-management, Property 8: Schema
        url, field, limit = target
        self._assert_rejected("patch", url, {field: "a" * (limit + extra)})

    @settings(max_examples=25, deadline=None)
    @given(extra=st.integers(min_value=1, max_value=20), which=st.sampled_from(["order", "technologies", "title"]))
    def test_over_bound_service_values_rejected(self, extra, which):
        # Feature: content-landing-page-management, Property 8: Schema
        url = self._service_url()
        bad = {
            "order": 9999 + extra,
            "technologies": [f"t{i}" for i in range(20 + extra)],
            "title": "a" * (100 + extra),
        }[which]
        self._assert_rejected("patch", url, {which: bad})

    @settings(max_examples=25, deadline=None)
    @given(bad=_bad_schemes, where=st.sampled_from(["cta", "social"]))
    def test_non_http_urls_rejected(self, bad, where):
        # Feature: content-landing-page-management, Property 8: Schema
        if where == "cta":
            self._assert_rejected("patch", "hero/", {"cta_url": bad})
        else:
            self._assert_rejected(
                "patch", "site-settings/", {"social_links": [{"platform": "github", "url": bad}]}
            )

    @settings(max_examples=25, deadline=None)
    @given(target=_singleton, ch=_control_chars, prefix=_safe_text, suffix=_safe_text)
    def test_control_characters_rejected(self, target, ch, prefix, suffix):
        # Feature: content-landing-page-management, Property 8: Schema
        url, field, _ = target
        self._assert_rejected("patch", url, {field: f"{prefix}{ch}{suffix}"})

    @settings(max_examples=25, deadline=None)
    @given(
        target=_singleton.filter(lambda t: t[:2] not in NEWLINE_FIELDS),
        a=_safe_text,
        b=_safe_text,
    )
    def test_newlines_rejected_in_single_line_fields(self, target, a, b):
        # Feature: content-landing-page-management, Property 8: Schema
        url, field, _ = target
        self._assert_rejected("patch", url, {field: f"{a}\n{b}"})

    @settings(max_examples=25, deadline=None)
    @given(ch=st.sampled_from(["é", "ü", "日", "€", "я"]), split=st.booleans())
    def test_oversize_draft_rejected(self, ch, split):
        # Feature: content-landing-page-management, Property 8: Schema
        # Each non-ASCII character serializes to 6 bytes of JSON; all fields are within
        # their own max_length yet the whole draft exceeds 20,000 bytes.
        payload = {"intro": ch * 2000, "mission": ch * 1000, "vision": ch * 1000}
        if split:
            payload["values"] = [{"title": ch * 80, "description": ch * 300} for _ in range(12)]
        self._assert_rejected("put", "about/", payload)

    @settings(max_examples=25, deadline=None)
    @given(target=_singleton, word=_safe_text.map(str.strip).filter(bool), tag=_tag_names)
    def test_html_tags_stripped_on_accepted_writes(self, target, word, tag):
        # Feature: content-landing-page-management, Property 8: Schema
        url, field, _ = target
        name = tag.split()[0]
        resp = self.client.patch(PREFIX + url, {field: f"<{tag}>{word}</{name}>"}, format="json")
        self.assertEqual(resp.status_code, 200, resp.content)
        stored = resp.json()["draft"][field]
        self.assertNotIn("<", stored)
        self.assertNotIn(">", stored)
        self.assertEqual(stored, word)
        self.assertEqual(self._snapshot(url)[0][field], word)

    @settings(max_examples=25, deadline=None)
    @given(word=_safe_text.map(str.strip).filter(bool), tag=_tag_names)
    def test_html_tags_stripped_in_service_writes(self, word, tag):
        # Feature: content-landing-page-management, Property 8: Schema
        name = tag.split()[0]
        resp = self.client.post(
            PREFIX + "services/",
            {"title": f"<{tag}>{word}</{name}>", "technologies": [f"<{tag}>{word}</{name}>"]},
            format="json",
        )
        self.assertEqual(resp.status_code, 201, resp.content)
        draft = resp.json()["draft"]
        self.assertEqual(draft["title"], word)
        self.assertEqual(draft["technologies"], [word])
        self.assertTrue(Service.objects.filter(pk=resp.json()["id"]).exists())


class EdgeControlCharacterTests(TestCase):
    """Deterministic cases: whitespace-like control chars must be rejected, not trimmed away."""

    EDGE_CHARS = ["\x0b", "\x0c", "\x1c", "\x1d", "\x1e", "\x1f", "\x85"]

    @classmethod
    def setUpTestData(cls):
        cls.user = get_user_model().objects.create_user(
            email="schema-edge@example.com", password="pw-12345-xyz"
        )

    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.client.force_authenticate(self.user)

    def _patch(self, url, payload):
        return self.client.patch(PREFIX + url, payload, format="json")

    def test_edge_control_chars_rejected_in_text_fields(self):
        for ch in self.EDGE_CHARS:
            for value in (f"{ch}", f"{ch}abc", f"abc{ch}", f" {ch} ", f"a{ch}b"):
                for url, field in (("site-settings/", "team_name"), ("about/", "intro")):
                    resp = self._patch(url, {field: value})
                    self.assertEqual(resp.status_code, 400, (field, repr(value), resp.content))

    def test_edge_control_chars_rejected_in_cta_url(self):
        for ch in self.EDGE_CHARS:
            for value in (f"/path{ch}", f"{ch}/path", f"https://example.com{ch}"):
                resp = self._patch("hero/", {"cta_url": value})
                self.assertEqual(resp.status_code, 400, (repr(value), resp.content))

    def test_ordinary_edge_whitespace_still_trimmed(self):
        resp = self._patch("site-settings/", {"team_name": "  Acme "})
        self.assertEqual(resp.status_code, 200, resp.content)
        self.assertEqual(resp.json()["draft"]["team_name"], "Acme")
        resp = self._patch("site-settings/", {"team_name": "Acme\n"})
        self.assertEqual(resp.status_code, 400, resp.content)
        resp = self._patch("about/", {"intro": "\nHello\n"})
        self.assertEqual(resp.status_code, 200, resp.content)
        self.assertEqual(resp.json()["draft"]["intro"], "Hello")
