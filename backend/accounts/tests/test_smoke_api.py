"""Smoke tests for docs, health, static files and CORS preflight.
Validates: Requirements 10.4, 11.1, 11.2, 11.3, 11.4, 12.4, 12.6, 13.1
"""
import tempfile
from io import StringIO

from django.core.management import call_command
from django.test import SimpleTestCase, TestCase, override_settings

ORIGIN = "http://allowed.test"


class SmokeApiTests(TestCase):
    def test_schema_generates_without_warnings(self):
        out = StringIO()
        call_command("spectacular", fail_on_warn=True, file=None, stdout=out)
        self.assertIn("openapi", out.getvalue())

    def test_schema_and_docs_return_200(self):
        self.assertEqual(self.client.get("/api/schema/").status_code, 200)
        self.assertEqual(self.client.get("/api/docs/").status_code, 200)

    def test_health_returns_json_status(self):
        response = self.client.get("/api/public/health/")
        self.assertEqual(response.status_code, 200)
        self.assertIn("status", response.json())

    @override_settings(CORS_ALLOWED_ORIGINS=[ORIGIN])
    def test_preflight_allows_authorization_and_content_type(self):
        response = self.client.options(
            "/api/auth/login/",
            HTTP_ORIGIN=ORIGIN,
            HTTP_ACCESS_CONTROL_REQUEST_METHOD="POST",
            HTTP_ACCESS_CONTROL_REQUEST_HEADERS="authorization,content-type",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Access-Control-Allow-Origin"], ORIGIN)
        allowed = response["Access-Control-Allow-Headers"].lower()
        self.assertIn("authorization", allowed)
        self.assertIn("content-type", allowed)


class CollectStaticSmokeTests(SimpleTestCase):
    def test_collectstatic_succeeds_with_production_storage(self):
        with tempfile.TemporaryDirectory() as root:
            with override_settings(
                STATIC_ROOT=root,
                STORAGES={
                    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
                    "staticfiles": {
                        "BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"
                    },
                },
            ):
                call_command("collectstatic", interactive=False, verbosity=0)
