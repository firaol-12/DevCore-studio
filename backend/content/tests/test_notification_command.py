from django.core.cache import cache
from io import StringIO
from unittest import mock

from django.core import mail
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase, override_settings

from content.models import ContactMessage

DATA = {"name": "Ann", "email": "ann@example.com", "subject": "Hi", "message": "Hello there"}


@override_settings(CONTACT_NOTIFICATION_EMAILS=["owner@example.com"])
class SendPendingNotificationsTests(TestCase):
    def setUp(self):
        cache.clear()

    def run_cmd(self, **kw):
        out = StringIO()
        call_command("send_pending_contact_notifications", stdout=out, **kw)
        return out.getvalue()

    def test_retries_pending_and_failed_only(self):
        p = ContactMessage.objects.create(**DATA)
        f = ContactMessage.objects.create(notification_status="failed", **DATA)
        s = ContactMessage.objects.create(notification_status="sent", **DATA)
        out = self.run_cmd()
        for m in (p, f, s):
            m.refresh_from_db()
        self.assertEqual(p.notification_status, "sent")
        self.assertEqual(f.notification_status, "sent")
        self.assertEqual(s.notification_status, "sent")
        self.assertEqual(len(mail.outbox), 2)
        self.assertIn("2 sent", out)

    def test_limit_processes_oldest_first(self):
        a = ContactMessage.objects.create(**DATA)
        b = ContactMessage.objects.create(**DATA)
        self.run_cmd(limit=1)
        a.refresh_from_db()
        b.refresh_from_db()
        self.assertEqual(a.notification_status, "sent")
        self.assertEqual(b.notification_status, "pending")

    def test_failure_reported_and_stays_failed(self):
        m = ContactMessage.objects.create(**DATA)
        with mock.patch("django.core.mail.EmailMessage.send", side_effect=OSError("down")):
            out = self.run_cmd()
        m.refresh_from_db()
        self.assertEqual(m.notification_status, "failed")
        self.assertIn("1 not sent", out)

    def test_invalid_limit(self):
        with self.assertRaises(CommandError):
            self.run_cmd(limit=0)
