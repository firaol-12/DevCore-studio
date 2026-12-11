"""Property test for password reset confirmation.

Feature: django-backend-setup, Property 7: Reset tokens are single-use and set the password

**Validates: Requirements 6.3, 6.4, 6.5, 8.4, 13.4**
"""
import string

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from hypothesis import assume, given, settings, strategies as st
from hypothesis.extra.django import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from accounts.tokens import account_token_generator, build_uid

URL = "/api/auth/password-reset/confirm/"

_alphabet = string.ascii_letters + string.digits + "!#$%&*+-="
valid_passwords = st.text(alphabet=_alphabet, min_size=12, max_size=40)
# Always fails MinimumLengthValidator.
short_passwords = st.text(alphabet=_alphabet, min_size=0, max_size=7)


def _passes_validators(password, user):
    try:
        validate_password(password, user)
    except ValidationError:
        return False
    return True


class ResetConfirmPropertyTest(TestCase):
    def setUp(self):
        self.client = APIClient()

    def _make_users(self):
        User.objects.all().delete()
        user = User.objects.create_user(
            email="reset@example.com", password="Original-Pass-9731", is_active=True
        )
        other = User.objects.create_user(
            email="other@example.com", password="Another-Pass-4417", is_active=True
        )
        return user, other

    def _confirm(self, user, token, password, uid=None):
        return self.client.post(
            URL,
            {"uid": uid or build_uid(user), "token": token, "new_password": password},
            format="json",
        )

    @settings(max_examples=100, deadline=None)
    @given(
        new_password=valid_passwords,
        second_password=valid_passwords,
        bad_password=short_passwords,
        mutation=st.integers(min_value=0, max_value=2),
        position=st.integers(min_value=0, max_value=1000),
    )
    def test_reset_tokens_are_single_use_and_set_the_password(
        self, new_password, second_password, bad_password, mutation, position
    ):
        """Feature: django-backend-setup, Property 7: Reset tokens are single-use and set the password"""
        user, other = self._make_users()
        assume(_passes_validators(new_password, user))
        assume(_passes_validators(second_password, user))
        assume(new_password != second_password)

        token = account_token_generator.make_token(user)
        other_token = account_token_generator.make_token(other)
        original_hash = user.password
        other_hash = other.password

        # Another user's token is rejected and changes nothing.
        resp = self._confirm(user, other_token, new_password)
        self.assertEqual(resp.status_code, 400)

        # A modified token is rejected.
        idx = position % len(token)
        replacement = "a" if token[idx] != "a" else "b"
        if mutation == 0:
            modified = token[:idx] + replacement + token[idx + 1 :]
        elif mutation == 1:
            modified = token + "x"
        else:
            modified = token[:-1]
        resp = self._confirm(user, modified, new_password)
        self.assertEqual(resp.status_code, 400)

        # A password failing the validators is rejected and the token stays usable.
        resp = self._confirm(user, token, bad_password)
        self.assertEqual(resp.status_code, 400)

        user.refresh_from_db()
        self.assertEqual(user.password, original_hash)

        # The valid token sets the password.
        resp = self._confirm(user, token, new_password)
        self.assertEqual(resp.status_code, 200)
        user.refresh_from_db()
        self.assertTrue(user.check_password(new_password))
        self.assertNotEqual(user.password, new_password)

        # Reuse of the same token fails and leaves the password untouched.
        resp = self._confirm(user, token, second_password)
        self.assertEqual(resp.status_code, 400)
        user.refresh_from_db()
        self.assertTrue(user.check_password(new_password))
        self.assertFalse(user.check_password(second_password))

        # The other user was never affected.
        other.refresh_from_db()
        self.assertEqual(other.password, other_hash)
