"""Property test for unknown paths.
Feature: django-backend-setup, Property 15: Unknown paths return JSON 404
**Validates: Requirements 12.5**
"""
import json

from django.test import Client, override_settings
from hypothesis import assume, given, settings, strategies as st
from hypothesis.extra.django import TestCase

RESERVED = ("/api/auth/", "/api/admin/", "/api/public/", "/api/docs/", "/api/schema/", "/static/")
SEGMENT = st.text(alphabet="abcdefghijklmnopqrstuvwxyz0123456789-_.", min_size=1, max_size=12)
PATHS = st.lists(SEGMENT, min_size=1, max_size=4).map(
    lambda parts: "/" + "/".join(parts) + ("/" if len(parts) % 2 else "")
)


class UnknownPathsPropertyTest(TestCase):
    @override_settings(DEBUG=False, SECURE_SSL_REDIRECT=False, ALLOWED_HOSTS=["testserver"])
    @settings(max_examples=100, deadline=None)
    @given(path=PATHS)
    def test_unknown_paths_return_json_404(self, path):
        assume(not any(path.startswith(p) or path + "/" == p for p in RESERVED))
        assume(path not in ("/api/auth", "/api/admin", "/api/public", "/api/docs", "/api/schema", "/static"))
        response = Client(raise_request_exception=False).get(path)
        self.assertEqual(response.status_code, 404, path)
        self.assertIn("application/json", response["Content-Type"])
        body = json.loads(response.content)
        self.assertIsInstance(body, dict)
