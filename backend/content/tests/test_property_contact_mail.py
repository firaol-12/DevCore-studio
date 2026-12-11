"""Property test for contact email failure.
Feature: content-landing-page-management, Property 14: Contact email failure
**Validates: Requirements 14.1, 14.3, 14.4**
"""
from unittest import mock

from django.core.cache import cache
from django.test import override_settings
from hypothesis import HealthCheck, given, settings, strategies as st
from hypothesis.extra.django import TestCase
from rest_framework.test import APIClient

from content.models import ContactMessage
from content.views.public import CONTACT_ACCEPTED_MESSAGE

URL = "/api/public/contact/"
_SETTINGS = dict(
    max_examples=25, deadline=None,
    suppress_health_check=[HealthCheck.too_slow, HealthCheck.differing_executors],
)
# Marker keeps the error text distinguishable from the fixed response body.
_error_text = st.text(
    alphabet=st.characters(blacklist_categories=("Cs", "Cc")), min_size=0, max_size=600
).map(lambda s: "QZXERR" + s)
_exc_type = st.sampled_from([RuntimeError, OSError, ValueError, Exception])


@override_settings(
    CONTACT_NOTIFICATION_EMAILS=["team@example.com"], DEFAULT_FROM_EMAIL="from@example.com"
)
class ContactMailFailurePropertyTests(TestCase):
    def setUp(self):
        cache.clear()

    @settings(**_SETTINGS)
    @given(text=_error_text, exc_type=_exc_type)
    def test_mail_failure_keeps_message_and_hides_error(self, text, exc_type):
        cache.clear()
        ContactMessage.objects.all().delete()
        seen_at_send = []

        def boom(*args, **kwargs):
            # Row must already be persisted when the send is attempted (14.1).
            seen_at_send.append(ContactMessage.objects.count())
            raise exc_type(text)

        payload = {
            "name": "Ada Lovelace",
            "email": "ada@example.com",
            "subject": "Hello",
            "message": "A perfectly valid message 123",
        }
        with mock.patch("django.core.mail.EmailMessage.send", side_effect=boom):
            resp = APIClient().post(URL, payload, format="json")

        self.assertEqual(resp.status_code, 201)
        self.assertEqual(resp.json(), {"detail": CONTACT_ACCEPTED_MESSAGE})
        self.assertNotIn("QZXERR", resp.content.decode())
        self.assertEqual(seen_at_send, [1])

        row = ContactMessage.objects.get()
        self.assertEqual(row.notification_status, "failed")
        self.assertLessEqual(len(row.notification_error), 255)
        self.assertEqual(row.notification_error, str(exc_type(text))[:255])
