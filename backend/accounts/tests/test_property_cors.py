"""Property test for the CORS allow-list.

Feature: django-backend-setup, Property 14: CORS allow-list

**Validates: Requirements 10.1, 10.2, 10.3**
"""
import os
from unittest import mock

import environ
from django.test import override_settings
from hypothesis import given, settings, strategies as st
from hypothesis.extra.django import TestCase

_hosts = st.from_regex(r"[a-z][a-z0-9]{0,10}(\.[a-z]{2,5}){1,2}", fullmatch=True)
_origins = st.builds(
    lambda scheme, host, port: f"{scheme}://{host}" + (f":{port}" if port else ""),
    st.sampled_from(["http", "https"]),
    _hosts,
    st.one_of(st.none(), st.integers(min_value=1, max_value=65535)),
)
_origin_lists = st.lists(_origins, min_size=1, max_size=5, unique=True)


class CorsAllowListPropertyTests(TestCase):
    @settings(max_examples=100, deadline=None)
    @given(allowed=_origin_lists)
    def test_comma_separated_env_parses_to_exact_list(self, allowed):
        # Feature: django-backend-setup, Property 14: CORS allow-list
        with mock.patch.dict(os.environ, {"CORS_ALLOWED_ORIGINS": ",".join(allowed)}):
            parsed = environ.Env().list("CORS_ALLOWED_ORIGINS", default=[])
        self.assertEqual(parsed, allowed)

    @settings(max_examples=100, deadline=None)
    @given(
        allowed=st.lists(_origins, max_size=5, unique=True),
        origin=_origins,
        pick_allowed=st.booleans(),
    )
    def test_allow_origin_header_present_iff_origin_allowed(
        self, allowed, origin, pick_allowed
    ):
        # Feature: django-backend-setup, Property 14: CORS allow-list
        if pick_allowed and allowed:
            origin = allowed[0]
        with override_settings(CORS_ALLOWED_ORIGINS=allowed):
            response = self.client.get("/api/public/health/", HTTP_ORIGIN=origin)
        if origin in allowed:
            self.assertEqual(response["Access-Control-Allow-Origin"], origin)
        else:
            self.assertNotIn("Access-Control-Allow-Origin", response)
