"""End-to-end tests for the public contact endpoint, notification command and admin."""
from io import StringIO
from unittest import mock

from django.contrib import admin
from django.contrib.auth import get_user_model
from django.core import mail
from django.core.cache import cache
from django.core.management import call_command
from django.test import RequestFactory, TestCase, override_settings
from rest_framework.test import APIClient

from content.models import ContactMessage, Service, SiteSettings
from content.throttles import ContactBurstThrottle, ContactThrottle

URL = "/api/public/contact/"
OK = {"detail": "Thanks, your message was received."}


def payload(**kw):
    data = {"name": "Ada", "email": "ada@example.com", "message": "We need a mobile app."}
    data.update(kw)
    return data


@override_settings(
    CONTACT_NOTIFICATION_EMAILS=["team@example.com"], DEFAULT_FROM_EMAIL="site@example.com"
)
class ContactApiTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()

    # Requirements 12.1, 14.2: valid submission and email
    def test_valid_submission_stores_and_sends_mail(self):
        r = self.client.post(
            URL, payload(subject="Quote"), format="json",
            REMOTE_ADDR="9.8.7.6", HTTP_USER_AGENT="TestUA",
        )
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.json(), OK)
        msg = ContactMessage.objects.get()
        self.assertEqual(msg.ip_address, "9.8.7.6")
        self.assertEqual(msg.user_agent, "TestUA")
        self.assertEqual(msg.notification_status, "sent")
        self.assertEqual(len(mail.outbox), 1)
        out = mail.outbox[0]
        self.assertEqual(out.reply_to, ["ada@example.com"])
        self.assertEqual(out.from_email, "site@example.com")
        self.assertEqual(out.to, ["team@example.com"])

    # Requirement 12.3: no private data in the response
    def test_response_has_no_private_data(self):
        r = self.client.post(
            URL, payload(), format="json", REMOTE_ADDR="9.8.7.6", HTTP_USER_AGENT="TestUA"
        )
        body = r.content.decode()
        msg = ContactMessage.objects.get()
        self.assertEqual(list(r.json()), ["detail"])
        for secret in ("ada@example.com", "9.8.7.6", "TestUA", f'"id"'):
            self.assertNotIn(secret, body)
        self.assertNotIn("ip_address", body)
        self.assertIsNotNone(msg.pk)

    # Requirement 12.7: header injection
    def test_newline_in_name_subject_email_rejected(self):
        cases = {
            "name": "Ada\nBcc: evil@example.com",
            "subject": "Hi\r\nBcc: evil@example.com",
            "email": "ada@example.com\nBcc: evil@example.com",
        }
        for field, value in cases.items():
            with self.subTest(field=field):
                cache.clear()
                r = self.client.post(URL, payload(**{field: value}), format="json")
                self.assertEqual(r.status_code, 400)
                self.assertIn(field, r.json())
        self.assertEqual(ContactMessage.objects.count(), 0)
        self.assertEqual(mail.outbox, [])

    # Requirement 12.9: honeypot
    def test_honeypot_returns_success_and_stores_nothing(self):
        r = self.client.post(URL, payload(website="http://spam.example"), format="json")
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.json(), OK)
        self.assertEqual(ContactMessage.objects.count(), 0)
        self.assertEqual(mail.outbox, [])

    # Requirement 13.1/13.3: service validation
    def test_unpublished_and_missing_service_same_message(self):
        draft = Service.objects.create(draft_data={"title": "Draft"})
        responses = []
        for sid in (draft.pk, 999999):
            r = self.client.post(URL, payload(service=sid), format="json")
            self.assertEqual(r.status_code, 400)
            responses.append(r.json())
        self.assertEqual(responses[0], responses[1])
        self.assertEqual(responses[0]["service"], ["Unknown service."])
        self.assertEqual(ContactMessage.objects.count(), 0)

    def test_published_service_accepted(self):
        svc = Service.objects.create(published_data={"title": "Live"})
        r = self.client.post(URL, payload(service=svc.pk), format="json")
        self.assertEqual(r.status_code, 201)
        self.assertEqual(ContactMessage.objects.get().service_id, svc.pk)

    # Requirement 14.5: skipped without recipient
    @override_settings(CONTACT_NOTIFICATION_EMAILS=[])
    def test_skipped_when_no_recipient(self):
        r = self.client.post(URL, payload(), format="json")
        self.assertEqual(r.status_code, 201)
        self.assertEqual(ContactMessage.objects.get().notification_status, "skipped")
        self.assertEqual(mail.outbox, [])

    @override_settings(CONTACT_NOTIFICATION_EMAILS=[])
    def test_falls_back_to_published_site_contact_email(self):
        SiteSettings.objects.create(
            singleton_key=1, published_data={"contact_email": "site-owner@example.com"}
        )
        self.client.post(URL, payload(), format="json")
        self.assertEqual(mail.outbox[0].to, ["site-owner@example.com"])

    # Requirement 12.1/14.6: throttles
    def test_third_request_within_minute_is_429_with_retry_after(self):
        codes = [self.client.post(URL, payload(), format="json") for _ in range(3)]
        self.assertEqual([c.status_code for c in codes], [201, 201, 429])
        retry = codes[2].headers.get("Retry-After")
        self.assertIsNotNone(retry)
        self.assertGreater(int(retry), 0)
        self.assertLessEqual(int(retry), 60)
        self.assertEqual(ContactMessage.objects.count(), 2)

    def test_sixth_request_within_hour_is_429(self):
        clock = {"now": 1_000_000.0}

        def fake_time(_self=None):
            return clock["now"]

        codes = []
        with mock.patch.object(ContactBurstThrottle, "timer", fake_time), mock.patch.object(
            ContactThrottle, "timer", fake_time
        ):
            for _ in range(6):
                r = self.client.post(URL, payload(), format="json")
                codes.append(r.status_code)
                clock["now"] += 61  # clears the per-minute window each time
        self.assertEqual(codes, [201] * 5 + [429])
        self.assertIn("Retry-After", r.headers)
        self.assertGreater(int(r.headers["Retry-After"]), 0)

    def test_throttle_is_per_ip(self):
        for _ in range(3):
            self.client.post(URL, payload(), format="json", REMOTE_ADDR="1.1.1.1")
        r = self.client.post(URL, payload(), format="json", REMOTE_ADDR="2.2.2.2")
        self.assertEqual(r.status_code, 201)


@override_settings(CONTACT_NOTIFICATION_EMAILS=["owner@example.com"])
class NotificationCommandTests(TestCase):
    def setUp(self):
        cache.clear()

    def run_cmd(self, **kw):
        out = StringIO()
        call_command("send_pending_contact_notifications", stdout=out, **kw)
        return out.getvalue()

    # Requirement 14.9: command retries failed rows
    def test_failed_row_from_api_is_retried_by_command(self):
        with mock.patch(
            "content.services.EmailMessage.send", side_effect=OSError("smtp down")
        ):
            r = APIClient().post(URL, payload(), format="json")
        self.assertEqual(r.status_code, 201)
        msg = ContactMessage.objects.get()
        self.assertEqual(msg.notification_status, "failed")
        self.assertIn("smtp down", msg.notification_error)
        self.assertEqual(mail.outbox, [])

        out = self.run_cmd()
        msg.refresh_from_db()
        self.assertEqual(msg.notification_status, "sent")
        self.assertEqual(msg.notification_error, "")
        self.assertIsNotNone(msg.notified_at)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].reply_to, ["ada@example.com"])
        self.assertIn("1 sent", out)

    def test_still_failing_row_stays_failed(self):
        msg = ContactMessage.objects.create(
            name="Ann", email="ann@example.com", message="Hello there", notification_status="failed"
        )
        with mock.patch("content.services.EmailMessage.send", side_effect=OSError("down")):
            out = self.run_cmd()
        msg.refresh_from_db()
        self.assertEqual(msg.notification_status, "failed")
        self.assertIn("1 not sent", out)


class ContactAdminTests(TestCase):
    # Requirement 16.8: ip_address read-only in the admin (site is not URL-mounted,
    # so inspect the ModelAdmin form directly).
    def setUp(self):
        cache.clear()

    def test_ip_address_is_readonly_not_editable(self):
        ma = admin.site._registry[ContactMessage]
        request = RequestFactory().get("/")
        request.user = get_user_model()(is_superuser=True, is_staff=True, is_active=True)
        msg = ContactMessage.objects.create(
            name="Ann", email="ann@example.com", message="Hello there", ip_address="5.6.7.8"
        )
        self.assertIn("ip_address", ma.get_readonly_fields(request, msg))
        form = ma.get_form(request, msg, fields=None)
        self.assertNotIn("ip_address", form.base_fields)
        self.assertIn("ip_address", ma.get_fields(request, msg))
