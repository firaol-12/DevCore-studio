"""Property test for contact storage and validation.
Feature: content-landing-page-management, Property 13: Contact storage
**Validates: Requirements 12.1, 12.2, 12.3, 12.4, 12.5, 13.1, 13.2**
"""
from django.core import mail
from django.core.cache import cache
from django.test import override_settings
from hypothesis import given, settings, strategies as st
from hypothesis.extra.django import TestCase
from rest_framework.test import APIClient

from content.models import ContactMessage

URL = "/api/public/contact/"
OK = {"detail": "Thanks, your message was received."}
_alnum = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"

names = st.text(alphabet=_alnum + " -", min_size=2, max_size=40).filter(lambda s: len(s.strip()) >= 2)
local = st.text(alphabet="abcdefghijklmnopqrstuvwxyz0123456789", min_size=1, max_size=15)
emails = local.map(lambda s: f"{s}@example.com")
subjects = st.text(alphabet=_alnum + " .,!?", max_size=60)
messages = st.text(alphabet=_alnum + " .,\n", min_size=10, max_size=200).filter(
    lambda s: len(s.strip()) >= 10 and any(c.isalnum() for c in s)
)
control = st.sampled_from(["\x00", "\x01", "\x07", "\x0b", "\x1f", "\x7f", "\n", "\r", "\t"])


def _valid(name, email, subject, message, **extra):
    data = {"name": name, "email": email, "subject": subject, "message": message}
    data.update(extra)
    return data


@override_settings(CONTACT_NOTIFICATION_EMAILS=["team@example.com"])
class ContactStoragePropertyTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()

    def _post(self, data):
        cache.clear()  # test-only throttle bypass (2/minute limits)
        mail.outbox.clear()
        return self.client.post(URL, data, format="json")

    @settings(max_examples=25, deadline=None)
    @given(name=names, email=emails, subject=subjects, message=messages)
    def test_valid_input_stores_exactly_one(self, name, email, subject, message):
        before = ContactMessage.objects.count()
        r = self._post(_valid(name, email, subject, message))
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.json(), OK)
        self.assertEqual(ContactMessage.objects.count(), before + 1)
        stored = ContactMessage.objects.latest("pk")
        self.assertIn(
            stored.notification_status,
            [ContactMessage.Notification.PENDING, ContactMessage.Notification.SENT],
        )

    @settings(max_examples=25, deadline=None)
    @given(
        field=st.sampled_from(["name", "email", "subject"]),
        ch=control,
        name=names, email=emails, subject=subjects, message=messages,
        pos=st.integers(0, 5),
    )
    def test_control_chars_rejected(self, field, ch, name, email, subject, message, pos):
        data = _valid(name, email, subject, message)
        value = data[field]
        i = min(pos, len(value))
        data[field] = value[:i] + ch + value[i:]
        before = ContactMessage.objects.count()
        r = self._post(data)
        self.assertEqual(r.status_code, 400)
        self.assertEqual(ContactMessage.objects.count(), before)
        self.assertEqual(len(mail.outbox), 0)

    @settings(max_examples=25, deadline=None)
    @given(
        name=names, email=emails,
        message=st.text(alphabet=" .,!?-_\n\t", min_size=10, max_size=50),
    )
    def test_message_without_letter_or_digit_rejected(self, name, email, message):
        before = ContactMessage.objects.count()
        r = self._post(_valid(name, email, "", message))
        self.assertEqual(r.status_code, 400)
        self.assertEqual(ContactMessage.objects.count(), before)

    @settings(max_examples=25, deadline=None)
    @given(
        name=names, email=emails, subject=subjects, message=messages,
        bad_email=st.sampled_from(["nope", "a@", "@b.com", "", "a b@c.com"]),
        short_name=st.sampled_from(["", "a", " "]),
    )
    def test_invalid_input_returns_400_and_stores_nothing(
        self, name, email, subject, message, bad_email, short_name
    ):
        before = ContactMessage.objects.count()
        for data in (
            _valid(name, bad_email, subject, message),
            _valid(short_name, email, subject, message),
            _valid(name, email, subject, message[:9]),
        ):
            r = self._post(data)
            self.assertEqual(r.status_code, 400)
        self.assertEqual(ContactMessage.objects.count(), before)

    @settings(max_examples=25, deadline=None)
    @given(
        name=names, email=emails, subject=subjects, message=messages,
        website=st.text(alphabet=_alnum + ":/.", min_size=1, max_size=50).filter(
            lambda s: s.strip() != ""
        ),
    )
    def test_honeypot_same_response_nothing_stored(self, name, email, subject, message, website):
        before = ContactMessage.objects.count()
        r = self._post(_valid(name, email, subject, message, website=website))
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.json(), OK)
        self.assertEqual(ContactMessage.objects.count(), before)
        self.assertEqual(len(mail.outbox), 0)
