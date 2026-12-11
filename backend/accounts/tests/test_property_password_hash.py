"""Property test for password hashing.

Feature: django-backend-setup, Property 2: Passwords are stored hashed

**Validates: Requirements 3.6**
"""
from hypothesis import given, settings, strategies as st
from hypothesis.extra.django import TestCase

from accounts.models import User

# Exclude surrogate code points, which cannot be encoded to UTF-8.
passwords = st.text(
    alphabet=st.characters(blacklist_categories=("Cs",)),
    min_size=0,
    max_size=100,
)


class PasswordHashingPropertyTest(TestCase):
    @settings(max_examples=100, deadline=None)
    @given(password=passwords)
    def test_password_is_stored_hashed(self, password):
        """Feature: django-backend-setup, Property 2: Passwords are stored hashed"""
        user = User.objects.create_user(email="hash@example.com", password=password)
        user.refresh_from_db()

        self.assertNotEqual(user.password, password)
        self.assertTrue(user.check_password(password))
