"""End-to-end flow: edit drafts, preview, publish, public read, contact, overview.

**Validates: Requirements 4.2, 5.1, 8.1, 9.1, 11.1, 12.1, 16.5**
"""
import io
import shutil
import tempfile

from django.core import mail
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from PIL import Image
from rest_framework.test import APIClient

from accounts.models import Role, User
from content.models import ContactMessage

_MEDIA_ROOT = tempfile.mkdtemp(prefix="lp-flow-tests-")
BASE = "/api/admin/content"


def png(name="logo.png"):
    buf = io.BytesIO()
    Image.new("RGB", (8, 8), "red").save(buf, format="PNG")
    return SimpleUploadedFile(name, buf.getvalue(), content_type="image/png")


@override_settings(MEDIA_ROOT=_MEDIA_ROOT)
class ContentEndToEndFlowTests(TestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(_MEDIA_ROOT, ignore_errors=True)

    def setUp(self):
        cache.clear()
        member = User.objects.create_user(email="member@example.com", password="pw-12345-Xyz!")
        publisher = User.objects.create_user(
            email="pub@example.com", password="pw-12345-Xyz!", role=Role.ADMIN
        )
        self.member = APIClient()
        self.member.force_authenticate(member)
        self.publisher = APIClient()
        self.publisher.force_authenticate(publisher)
        self.visitor = APIClient()

    def _ok(self, resp, code=200):
        self.assertEqual(resp.status_code, code, resp.content)
        return resp

    def test_full_flow(self):
        m, p, v = self.member, self.publisher, self.visitor

        # Nothing published yet.
        home = self._ok(v.get("/api/public/home/")).json()
        self.assertIsNone(home["hero"])
        self.assertEqual(home["services"], [])

        # Member edits every section.
        self._ok(m.put(f"{BASE}/site-settings/", {
            "team_name": "Acme Team", "contact_email": "team@example.com",
            "phone": "+1 555 0100",
            "social_links": [{"platform": "github", "url": "https://github.com/acme"}],
            "footer_text": "Copyright Acme",
        }, format="json"))
        self._ok(m.post(f"{BASE}/site-settings/logo/", {"logo": png()}, format="multipart"), 200)
        self._ok(m.put(f"{BASE}/hero/", {
            "headline": "We build things", "subheadline": "Quality software",
            "cta_label": "Contact", "cta_url": "/contact",
        }, format="json"))
        self._ok(m.put(f"{BASE}/about/", {
            "intro": "About us", "mission": "Ship", "vision": "Grow",
            "values": [{"title": "Care", "description": "We care"}],
        }, format="json"))
        self._ok(m.put(f"{BASE}/team-section/", {"heading": "Our team", "intro": "Meet us"}, format="json"))
        s1 = self._ok(m.post(f"{BASE}/services/", {
            "title": "Web", "description": "Websites", "technologies": ["Django"], "order": 1,
        }, format="json"), 201).json()
        self._ok(m.post(f"{BASE}/services/", {
            "title": "Mobile", "description": "Apps", "technologies": ["Kotlin"], "order": 2,
        }, format="json"), 201).json()

        # Members cannot publish; visitors still see nothing.
        self.assertEqual(m.post(f"{BASE}/hero/publish/").status_code, 403)
        self.assertIsNone(v.get("/api/public/home/").json()["hero"])

        # Publisher previews drafts.
        prev = self._ok(p.get(f"{BASE}/preview/")).json()
        self.assertEqual(prev["hero"]["headline"], "We build things")
        self.assertEqual(prev["site_settings"]["team_name"], "Acme Team")
        self.assertTrue(prev["site_settings"]["logo_url"])
        self.assertEqual([s["title"] for s in prev["services"]], ["Web", "Mobile"])
        self.assertTrue(prev["meta"]["sections"]["hero"]["publishable"])

        # Publisher publishes sections and all services.
        for section in ("site-settings", "hero", "about", "team-section"):
            r = self._ok(p.post(f"{BASE}/{section}/publish/", {}, format="json"))
            self.assertEqual(r.json()["state"], "published")
        self._ok(p.post(f"{BASE}/services/publish-all/", {}, format="json"))

        # Visitor sees published content.
        home = self._ok(v.get("/api/public/home/")).json()
        self.assertEqual(home["site_settings"]["team_name"], "Acme Team")
        self.assertTrue(home["site_settings"]["logo_url"])
        self.assertEqual(home["hero"]["headline"], "We build things")
        self.assertEqual(home["about"]["intro"], "About us")
        self.assertEqual(home["team_section"]["heading"], "Our team")
        self.assertEqual([s["title"] for s in home["services"]], ["Web", "Mobile"])

        # A later draft edit is not visible publicly.
        self._ok(m.patch(f"{BASE}/hero/", {"headline": "Draft only"}, format="json"))
        home = self._ok(v.get("/api/public/home/")).json()
        self.assertEqual(home["hero"]["headline"], "We build things")
        self.assertEqual(
            self._ok(p.get(f"{BASE}/preview/")).json()["hero"]["headline"], "Draft only"
        )

        # Visitor submits the contact form for a published service.
        r = v.post("/api/public/contact/", {
            "name": "Visitor", "email": "visitor@example.com", "subject": "Hello",
            "message": "I would like a website please.", "service": s1["id"],
        }, format="json")
        self._ok(r, 201)
        msg = ContactMessage.objects.get()
        self.assertEqual(msg.service_id, s1["id"])
        self.assertEqual(len(mail.outbox), 1)

        # Publisher overview is consistent.
        ov = self._ok(p.get("/api/admin/overview/")).json()
        self.assertEqual(ov["contact_messages"]["total"], 1)
        self.assertEqual(ov["contact_messages"]["unread"], 1)
        self.assertEqual(ov["members"]["total"], 2)
        # 4 singletons + 2 services; hero is modified, rest published.
        self.assertEqual(ov["content"]["total"], 6)
        self.assertEqual(ov["content"]["published"], 5)
        self.assertEqual(ov["content"]["modified"], 1)
        self.assertEqual(ov["content"]["unpublished"], 0)
