"""Unit tests for content schemas and validators (Requirements 3.5-3.12, 3.16)."""
from django.test import SimpleTestCase
from rest_framework.exceptions import ValidationError

from content.schemas import (
    AboutData,
    HeroData,
    ServiceData,
    SiteSettingsData,
    TeamSectionData,
    validate_publishable,
    validate_shape,
)


class UnknownKeysTests(SimpleTestCase):
    def test_unknown_top_level_key_rejected(self):
        with self.assertRaises(ValidationError) as ctx:
            validate_shape(HeroData, {"headline": "Hi", "evil": "x"})
        self.assertIn("evil", ctx.exception.detail)

    def test_unknown_key_in_nested_item_rejected(self):
        with self.assertRaises(ValidationError):
            validate_shape(AboutData, {"values": [{"title": "T", "extra": 1}]})

    def test_non_dict_rejected(self):
        with self.assertRaises(ValidationError):
            validate_shape(HeroData, ["headline"])


class BoundsTests(SimpleTestCase):
    def test_max_length_accepted_and_exceeded(self):
        validate_shape(HeroData, {"headline": "a" * 120})
        with self.assertRaises(ValidationError):
            validate_shape(HeroData, {"headline": "a" * 121})

    def test_cta_label_bound(self):
        with self.assertRaises(ValidationError):
            validate_shape(HeroData, {"cta_label": "a" * 41})

    def test_list_bounds(self):
        with self.assertRaises(ValidationError):
            validate_shape(AboutData, {"values": [{"title": "t"}] * 13})
        with self.assertRaises(ValidationError):
            validate_shape(
                SiteSettingsData,
                {"social_links": [{"platform": "github", "url": "https://a.com"}] * 11},
            )

    def test_service_order_bounds(self):
        validate_shape(ServiceData, {"order": 9999})
        for bad in (-1, 10000):
            with self.assertRaises(ValidationError):
                validate_shape(ServiceData, {"order": bad})

    def test_technologies_count_and_name_length(self):
        with self.assertRaises(ValidationError):
            validate_shape(ServiceData, {"technologies": [f"t{i}" for i in range(21)]})
        with self.assertRaises(ValidationError):
            validate_shape(ServiceData, {"technologies": ["x" * 51]})

    def test_invalid_platform_rejected(self):
        with self.assertRaises(ValidationError):
            validate_shape(
                SiteSettingsData, {"social_links": [{"platform": "myspace", "url": "https://a.com"}]}
            )


class UrlTests(SimpleTestCase):
    def test_social_url_schemes(self):
        for bad in ("javascript:alert(1)", "data:text/html,x", "ftp://a.com/x", "//a.com"):
            with self.assertRaises(ValidationError, msg=bad):
                validate_shape(
                    SiteSettingsData, {"social_links": [{"platform": "github", "url": bad}]}
                )
        out = validate_shape(
            SiteSettingsData, {"social_links": [{"platform": "github", "url": "https://github.com/x"}]}
        )
        self.assertEqual(out["social_links"][0]["url"], "https://github.com/x")

    def test_cta_url_accepts_http_and_relative(self):
        for ok in ("https://example.com/a", "http://example.com", "/contact", "#about"):
            self.assertEqual(validate_shape(HeroData, {"cta_url": ok})["cta_url"], ok)

    def test_cta_url_rejects_dangerous(self):
        for bad in (
            "javascript:alert(1)",
            "data:text/html,x",
            "//evil.com",
            "/\\evil.com",
            "/a b",
            "/a\x01b",
            "mailto:a@b.com",
            "example.com",
        ):
            with self.assertRaises(ValidationError, msg=repr(bad)):
                validate_shape(HeroData, {"cta_url": bad})


class TextSanitizingTests(SimpleTestCase):
    def test_tags_stripped_and_trimmed(self):
        out = validate_shape(HeroData, {"headline": "  <b>Hello</b> <script>x</script>  "})
        self.assertNotIn("<", out["headline"])
        self.assertTrue(out["headline"].startswith("Hello"))

    def test_control_chars_rejected(self):
        for bad in ("a\x00b", "a\x07b", "a\x1bb", "a\nb"):
            with self.assertRaises(ValidationError, msg=repr(bad)):
                validate_shape(HeroData, {"headline": bad})

    def test_newlines_allowed_only_in_multiline_fields(self):
        out = validate_shape(AboutData, {"intro": "line1\nline2"})
        self.assertEqual(out["intro"], "line1\nline2")
        with self.assertRaises(ValidationError):
            validate_shape(AboutData, {"intro": "a\x00b"})


class DraftSizeTests(SimpleTestCase):
    def test_oversized_draft_rejected(self):
        # Non-ASCII chars serialize to 6 bytes each in JSON, so this exceeds 20,000 bytes
        # while every field stays within its own max_length.
        data = {"intro": "字" * 2000, "mission": "字" * 1000, "vision": "字" * 1000}
        with self.assertRaises(ValidationError) as ctx:
            validate_shape(AboutData, data)
        self.assertIn("detail", ctx.exception.detail)

    def test_normal_draft_accepted(self):
        validate_shape(AboutData, {"intro": "字" * 100})


class BlankAndCompletenessTests(SimpleTestCase):
    def test_empty_payload_valid_in_shape_validation(self):
        for cls in (SiteSettingsData, HeroData, AboutData, ServiceData, TeamSectionData):
            out = validate_shape(cls, {})
            self.assertIsInstance(out, dict)

    def test_blank_strings_allowed_in_shape_validation(self):
        out = validate_shape(SiteSettingsData, {"team_name": "", "contact_email": "", "phone": ""})
        self.assertEqual(out["team_name"], "")
        self.assertEqual(out["contact_email"], "")

    def test_publishable_fails_when_required_blank(self):
        with self.assertRaises(ValidationError) as ctx:
            validate_publishable(SiteSettingsData, {"team_name": "  ", "contact_email": ""})
        self.assertEqual(set(ctx.exception.detail), {"team_name", "contact_email"})

        with self.assertRaises(ValidationError) as ctx:
            validate_publishable(ServiceData, {"title": "Only title"})
        self.assertEqual(set(ctx.exception.detail), {"description"})

        for cls, field in ((HeroData, "headline"), (AboutData, "intro"), (TeamSectionData, "heading")):
            with self.assertRaises(ValidationError) as ctx:
                validate_publishable(cls, {})
            self.assertIn(field, ctx.exception.detail)

    def test_publishable_passes_when_complete(self):
        out = validate_publishable(HeroData, {"headline": "Welcome"})
        self.assertEqual(out["headline"], "Welcome")

    def test_publishable_still_checks_shape(self):
        with self.assertRaises(ValidationError):
            validate_publishable(HeroData, {"headline": "ok", "bogus": 1})


class TechnologyDedupTests(SimpleTestCase):
    def test_case_insensitive_dedup_first_wins_and_trimmed(self):
        out = validate_shape(
            ServiceData, {"technologies": ["Python", " python ", "Django", "PYTHON", "django"]}
        )
        self.assertEqual(out["technologies"], ["Python", "Django"])

    def test_dedup_preserves_order(self):
        out = validate_shape(ServiceData, {"technologies": ["b", "a", "B", "c"]})
        self.assertEqual(out["technologies"], ["b", "a", "c"])
