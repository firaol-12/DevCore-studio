"""Property test for email normalization and case-insensitive identity.

Feature: django-backend-setup, Property 1: Email normalization and case-insensitive identity

**Validates: Requirements 3.2, 4.5**

The login part of the property is deferred until the login endpoint exists;
this covers the model level: lowercase storage and case-variant duplicates.
"""
from django.db import IntegrityError, transaction
from hypothesis import given, settings, strategies as st
from hypothesis.extra.django import TestCase

from accounts.models import User

_local = st.text(
    alphabet="abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789._-",
    min_size=1,
    max_size=20,
).filter(lambda s: s[0].isalnum() and s[-1].isalnum())
_domain = st.text(
    alphabet="abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
    min_size=1,
    max_size=15,
)
_tld = st.sampled_from(["com", "org", "NET", "Io", "dev"])


@st.composite
def email_and_variant(draw):
    email = f"{draw(_local)}@{draw(_domain)}.{draw(_tld)}"
    flips = draw(st.lists(st.booleans(), min_size=len(email), max_size=len(email)))
    variant = "".join(c.swapcase() if f else c for c, f in zip(email, flips))
    return email, variant


class EmailNormalizationPropertyTest(TestCase):
    # Feature: django-backend-setup, Property 1: Email normalization and case-insensitive identity
    @settings(max_examples=100, deadline=None)
    @given(pair=email_and_variant())
    def test_email_is_lowercased_and_case_variants_collide(self, pair):
        email, variant = pair
        user = User.objects.create_user(email, password="pw-12345678")
        user.refresh_from_db()
        self.assertEqual(user.email, email.lower())

        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                User.objects.create_user(variant, password="other-12345678")

        self.assertEqual(User.objects.filter(email__iexact=variant).count(), 1)
        self.assertEqual(User.objects.get(email__iexact=variant).pk, user.pk)
