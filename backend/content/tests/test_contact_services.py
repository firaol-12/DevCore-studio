from django.core.cache import cache
from unittest import mock

from django.core import mail
from django.test import RequestFactory, TestCase, override_settings

from content.models import ContactMessage, SiteSettings
from content.services import send_contact_notification, submit_contact

DATA = {"name": "Ann", "email": "ann@example.com", "subject": "Hi", "message": "Hello there"}


def req(ua="UA"):
    return RequestFactory().post("/", REMOTE_ADDR="1.2.3.4", HTTP_USER_AGENT=ua)


@override_settings(
    CONTACT_NOTIFICATION_EMAILS=["team@example.com"], DEFAULT_FROM_EMAIL="from@example.com"
)
class ContactServiceTests(TestCase):
    def setUp(self):
        cache.clear()

    def test_success_sends_and_records(self):
        m = submit_contact(dict(DATA, website=""), req("x" * 400))
        m.refresh_from_db()
        self.assertEqual(m.notification_status, "sent")
        self.assertIsNotNone(m.notified_at)
        self.assertEqual(m.ip_address, "1.2.3.4")
        self.assertEqual(len(m.user_agent), 255)
        out = mail.outbox[0]
        self.assertEqual(out.to, ["team@example.com"])
        self.assertEqual(out.from_email, "from@example.com")
        self.assertEqual(out.reply_to, ["ann@example.com"])
        self.assertEqual(out.content_subtype, "plain")
        self.assertNotIn("ann@example.com", out.subject)

    def test_honeypot_stores_nothing(self):
        self.assertIsNone(submit_contact(dict(DATA, website="http://spam"), req()))
        self.assertEqual(ContactMessage.objects.count(), 0)
        self.assertEqual(mail.outbox, [])

    def test_subject_single_line_and_capped(self):
        m = submit_contact(dict(DATA, subject="a\nb\r\nBcc: x" + "z" * 300, name="N\nM"), req())
        subj = mail.outbox[0].subject
        self.assertNotIn("\n", subj)
        self.assertNotIn("\r", subj)
        self.assertLessEqual(len(subj), 200)
        self.assertEqual(m.notification_status, "sent")

    def test_failure_saved_and_marked_failed(self):
        with mock.patch(
            "django.core.mail.EmailMessage.send", side_effect=RuntimeError("e" * 500)
        ):
            m = submit_contact(dict(DATA), req())
        m = ContactMessage.objects.get(pk=m.pk)
        self.assertEqual(m.notification_status, "failed")
        self.assertEqual(len(m.notification_error), 255)
        self.assertIsNone(m.notified_at)

    def test_send_returns_bool_and_never_raises(self):
        m = ContactMessage.objects.create(**DATA)
        with mock.patch("django.core.mail.EmailMessage.send", side_effect=OSError("down")):
            self.assertFalse(send_contact_notification(m))
        self.assertTrue(send_contact_notification(m))

    @override_settings(CONTACT_NOTIFICATION_EMAILS=[])
    def test_falls_back_to_published_contact_email(self):
        row = SiteSettings.load()
        row.published_data = {"contact_email": "site@example.com"}
        row.save()
        submit_contact(dict(DATA), req())
        self.assertEqual(mail.outbox[0].to, ["site@example.com"])

    @override_settings(CONTACT_NOTIFICATION_EMAILS=[])
    def test_skipped_without_recipients(self):
        m = submit_contact(dict(DATA), req())
        self.assertEqual(m.notification_status, "skipped")
        self.assertEqual(mail.outbox, [])
