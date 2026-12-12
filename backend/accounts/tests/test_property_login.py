"""Property test for login.

Feature: django-backend-setup, Property 4: Login succeeds only for active users with correct credentials
**Validates: Requirements 4.1, 4.2, 4.3, 4.4**

Also covers the login part of Property 1 (case-insensitive email login).
"""
from hypothesis import given, settings, strategies as st
from hypothesis.extra.django import TestCase
from rest_framework.test import APIClient

from accounts.models import Role, User

LOGIN_URL = "/api/auth/login/"

_alnum = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
_local = st.text(alphabet=_alnum + "._-", min_size=1, max_size=15).filter(
    lambda s: s[0].isalnum() and s[-1].isalnum()
)
_domain = st.text(alphabet=_alnum, min_size=1, max_size=10)
_emails = st.builds(lambda a, b, t: f"{a}@{b}.{t}", _local, _domain, st.sampled_from(["com", "org", "io"]))
# No whitespace: the serializer trims password input.
_passwords = st.text(
    alphabet=st.characters(min_codepoint=33, max_codepoint=126), min_size=1, max_size=30
)
_names = st.text(alphabet=_alnum + " ", min_size=0, max_size=30).map(str.strip)


@st.composite
def login_case(draw):
    email = draw(_emails)
    password = draw(_passwords)
    other_password = draw(_passwords.filter(lambda p: p != password))
    other_email = draw(_emails.filter(lambda e: e.lower() != email.lower()))
    flips = draw(st.lists(st.booleans(), min_size=len(email), max_size=len(email)))
    variant = "".join(c.swapcase() if f else c for c, f in zip(email, flips))
    return {
        "email": email,
        "variant": variant,
        "password": password,
        "other_password": other_password,
        "other_email": other_email,
        "full_name": draw(_names),
        "role": draw(st.sampled_from([Role.ADMIN, Role.MEMBER])),
        "is_active": draw(st.booleans()),
        "attempt": draw(st.sampled_from(["correct", "variant", "wrong_password", "unknown_email"])),
    }


class LoginPropertyTest(TestCase):
    # Feature: django-backend-setup, Property 4: Login succeeds only for active users with correct credentials
    @settings(max_examples=100, deadline=None)
    @given(case=login_case())
    def test_login_succeeds_iff_active_and_credentials_match(self, case):
        user = User.objects.create_user(
            case["email"],
            password=case["password"],
            full_name=case["full_name"],
            role=case["role"],
            is_active=case["is_active"],
        )
        client = APIClient()
        attempt = case["attempt"]
        email, password = {
            "correct": (case["email"], case["password"]),
            "variant": (case["variant"], case["password"]),
            "wrong_password": (case["email"], case["other_password"]),
            "unknown_email": (case["other_email"], case["password"]),
        }[attempt]
        credentials_match = attempt in ("correct", "variant")

        response = client.post(LOGIN_URL, {"email": email, "password": password}, format="json")

        if credentials_match and case["is_active"]:
            self.assertEqual(response.status_code, 200)
            body = response.json()
            self.assertTrue(body["access"])
            self.assertTrue(body["refresh"])
            self.assertEqual(
                body["user"],
                {
                    "id": user.pk,
                    "email": case["email"].lower(),
                    "full_name": case["full_name"],
                    "role": case["role"],
                },
            )
        else:
            self.assertEqual(response.status_code, 401)
            expected = client.post(
                LOGIN_URL,
                {"email": "nobody-at-all@nowhere.invalid", "password": "not-a-password"},
                format="json",
            )
            self.assertEqual(expected.status_code, 401)
            self.assertEqual(response.json(), expected.json())
