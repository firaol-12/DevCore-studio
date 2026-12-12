from django.core.cache import cache
from django.test import TestCase
from rest_framework.test import APIRequestFactory

from content.models import Service
from content.serializers import ContactSerializer
from content.throttles import ContactBurstThrottle, ContactThrottle


def valid(**kw):
    data = {"name": "Ada", "email": "ada@example.com", "message": "We need a mobile app."}
    data.update(kw)
    return data


class ContactSerializerTests(TestCase):
    def setUp(self):
        cache.clear()

    def errors(self, **kw):
        s = ContactSerializer(data=valid(**kw))
        self.assertFalse(s.is_valid())
        return s.errors

    def test_valid_minimal_and_trimming(self):
        s = ContactSerializer(data=valid(name="  Ada  ", message="  hello world 1  "))
        self.assertTrue(s.is_valid(), s.errors)
        self.assertEqual(s.validated_data["name"], "Ada")
        self.assertEqual(s.validated_data["message"], "hello world 1")
        self.assertEqual(s.validated_data["subject"], "")
        self.assertIsNone(s.validated_data["service"])
        self.assertEqual(s.validated_data["website"], "")

    def test_length_bounds(self):
        self.assertIn("name", self.errors(name="A"))
        self.assertIn("name", self.errors(name="a" * 101))
        self.assertIn("subject", self.errors(subject="s" * 151))
        self.assertIn("message", self.errors(message="short"))
        self.assertIn("message", self.errors(message="a" * 5001))
        self.assertIn("email", self.errors(email="a" * 250 + "@x.com"))
        self.assertIn("email", self.errors(email="not-an-email"))

    def test_control_characters_rejected(self):
        self.assertIn("name", self.errors(name="Ada\r\nBcc: x@y.z"))
        self.assertIn("subject", self.errors(subject="Hi\nBcc: x@y.z"))
        self.assertIn("name", self.errors(name="Ad\x00a"))
        self.assertIn("email", self.errors(email="a@example.com\r\nBcc: x@y.z"))

    def test_message_allows_newlines_but_needs_alnum(self):
        s = ContactSerializer(data=valid(message="line one\nline two"))
        self.assertTrue(s.is_valid(), s.errors)
        self.assertIn("message", self.errors(message="!!!! ???? ...."))

    def test_service_published_only_with_identical_message(self):
        pub = Service.objects.create(published_data={"title": "A"})
        draft = Service.objects.create(draft_data={"title": "B"})
        s = ContactSerializer(data=valid(service=pub.id))
        self.assertTrue(s.is_valid(), s.errors)
        msgs = {
            str(self.errors(service=sid)["service"][0])
            for sid in (draft.id, 999999, "abc")
        }
        self.assertEqual(msgs, {"Unknown service."})

    def test_honeypot_allowed_blank_or_filled(self):
        for v in ("", "http://spam"):
            s = ContactSerializer(data=valid(website=v))
            self.assertTrue(s.is_valid(), s.errors)
            self.assertEqual(s.validated_data["website"], v)


class ContactThrottleTests(TestCase):
    def setUp(self):
        cache.clear()

    def test_scopes_and_per_ip_limit(self):
        self.assertEqual(ContactBurstThrottle.scope, "contact_burst")
        self.assertEqual(ContactThrottle.scope, "contact")
        factory = APIRequestFactory()
        req = factory.post("/x/", REMOTE_ADDR="1.2.3.4")
        other = factory.post("/x/", REMOTE_ADDR="5.6.7.8")
        results = []
        for _ in range(3):
            t = ContactBurstThrottle()
            results.append(t.allow_request(req, None))
        self.assertEqual(results, [True, True, False])
        self.assertTrue(ContactBurstThrottle().allow_request(other, None))
