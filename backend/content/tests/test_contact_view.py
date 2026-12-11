from django.core import mail
from django.core.cache import cache
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from content.models import ContactMessage

URL = "/api/public/contact/"
OK = {"detail": "Thanks, your message was received."}


def payload(**kw):
    data = {"name": "Ada", "email": "ada@example.com", "message": "We need a mobile app."}
    data.update(kw)
    return data


@override_settings(CONTACT_NOTIFICATION_EMAILS=["team@example.com"])
class ContactViewTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()

    def test_success_returns_fixed_body_and_stores(self):
        r = self.client.post(URL, payload(), format="json")
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.json(), OK)
        self.assertEqual(ContactMessage.objects.count(), 1)
        self.assertEqual(len(mail.outbox), 1)

    def test_honeypot_same_response_nothing_stored(self):
        r = self.client.post(URL, payload(website="http://spam"), format="json")
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.json(), OK)
        self.assertEqual(ContactMessage.objects.count(), 0)
        self.assertEqual(len(mail.outbox), 0)

    def test_invalid_returns_400(self):
        r = self.client.post(URL, payload(email="nope"), format="json")
        self.assertEqual(r.status_code, 400)
        self.assertIn("email", r.json())
        self.assertEqual(ContactMessage.objects.count(), 0)

    def test_third_request_in_minute_is_throttled(self):
        codes = []
        for _ in range(3):
            r = self.client.post(URL, payload(), format="json")
            codes.append(r.status_code)
        self.assertEqual(codes, [201, 201, 429])
        self.assertIn("Retry-After", r.headers)

    def test_throttled_before_validation(self):
        for _ in range(2):
            self.client.post(URL, payload(), format="json")
        r = self.client.post(URL, {}, format="json")
        self.assertEqual(r.status_code, 429)

    def test_invalid_authorization_header_ignored(self):
        r = self.client.post(
            URL, payload(), format="json", HTTP_AUTHORIZATION="Bearer garbage.token.value"
        )
        self.assertEqual(r.status_code, 201)
