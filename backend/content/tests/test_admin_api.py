"""API tests for the authenticated content endpoints (/api/admin/content/).

**Validates: Requirements 3.1, 4.1, 4.2, 4.4, 4.5, 6.1, 6.4, 6.12, 7.2, 7.3, 7.4,
15.1, 15.2, 15.3, 15.6, 15.7, 16.5, 16.7**
"""
import io
import shutil
import tempfile

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from PIL import Image
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.models import Role
from content.models import AboutSection, HeroSection, Service, SiteSettings, TeamSectionIntro
from content.schemas import MAX_SERVICES

BASE = "/api/admin/content/"
_MEDIA_ROOT = tempfile.mkdtemp(prefix="lp-admin-api-tests-")

SECTIONS = {
    "site-settings": (SiteSettings, {"team_name": "Draft Team", "contact_email": "d@example.com"}),
    "hero": (HeroSection, {"headline": "Draft headline"}),
    "about": (AboutSection, {"intro": "Draft intro"}),
    "team-section": (TeamSectionIntro, {"heading": "Draft heading"}),
}
SERVICE = {"title": "Web", "description": "Websites", "technologies": ["Django"], "order": 0}


def png_upload(name="logo.png"):
    buf = io.BytesIO()
    Image.new("RGB", (8, 8), "red").save(buf, format="PNG")
    return SimpleUploadedFile(name, buf.getvalue(), content_type="image/png")


class ApiTestBase(TestCase):
    def setUp(self):
        cache.clear()
        User = get_user_model()
        self.admin = User.objects.create_user(
            email="admin@example.com", password="pw-12345-xyz", role=Role.ADMIN
        )
        self.member = User.objects.create_user(
            email="member@example.com", password="pw-12345-xyz", role=Role.MEMBER
        )
        self.admin_client = self.client_for(self.admin)
        self.member_client = self.client_for(self.member)
        self.anon = APIClient()

    @staticmethod
    def client_for(user):
        client = APIClient()
        token = RefreshToken.for_user(user).access_token
        client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        return client


class SectionApiTests(ApiTestBase):
    def test_draft_write_leaves_published_null_for_each_section(self):
        for path, (_model, data) in SECTIONS.items():
            with self.subTest(section=path):
                resp = self.member_client.put(f"{BASE}{path}/", data, format="json")
                self.assertEqual(resp.status_code, 200, resp.content)
                body = resp.json()
                for key, value in data.items():
                    self.assertEqual(body["draft"][key], value)
                self.assertIsNone(body["published"])
                self.assertEqual(body["state"], "unpublished")

    def test_publish_copies_draft_and_later_draft_edit_is_modified(self):
        for path, (_model, data) in SECTIONS.items():
            with self.subTest(section=path):
                self.member_client.put(f"{BASE}{path}/", data, format="json")
                resp = self.admin_client.post(f"{BASE}{path}/publish/", {}, format="json")
                self.assertEqual(resp.status_code, 200, resp.content)
                body = resp.json()
                self.assertEqual(body["state"], "published")
                for key, value in data.items():
                    self.assertEqual(body["published"][key], value)
                # Editing the draft afterwards must not change the live copy (sentinel).
                key = next(iter(data))
                resp = self.member_client.patch(f"{BASE}{path}/", {key: "SENTINEL"}, format="json")
                body = resp.json()
                self.assertEqual(body["draft"][key], "SENTINEL")
                self.assertEqual(body["published"][key], data[key])
                self.assertEqual(body["state"], "modified")

    def test_get_returns_envelope_for_member(self):
        for path in SECTIONS:
            resp = self.member_client.get(f"{BASE}{path}/")
            self.assertEqual(resp.status_code, 200)
            self.assertEqual(
                set(resp.json()),
                {"draft", "published", "state", "revision", "updated_at", "updated_by",
                 "published_at", "published_by"},
            )

    def test_member_cannot_publish_but_admin_can(self):
        self.member_client.put(f"{BASE}hero/", {"headline": "H"}, format="json")
        self.assertEqual(self.member_client.post(f"{BASE}hero/publish/").status_code, 403)
        self.assertEqual(self.anon.post(f"{BASE}hero/publish/").status_code, 401)
        self.assertEqual(self.admin_client.post(f"{BASE}hero/publish/").status_code, 200)

    def test_anonymous_cannot_read_or_write(self):
        for path in SECTIONS:
            self.assertEqual(self.anon.get(f"{BASE}{path}/").status_code, 401)
            self.assertEqual(self.anon.put(f"{BASE}{path}/", {}, format="json").status_code, 401)
            self.assertEqual(self.anon.patch(f"{BASE}{path}/", {}, format="json").status_code, 401)

    def test_inactive_user_is_rejected(self):
        client = self.client_for(self.admin)
        self.admin.is_active = False
        self.admin.save()
        self.assertEqual(client.get(f"{BASE}hero/").status_code, 401)
        self.assertEqual(client.post(f"{BASE}hero/publish/").status_code, 401)

    def test_publish_blocked_when_required_fields_blank(self):
        resp = self.admin_client.post(f"{BASE}hero/publish/", {}, format="json")
        self.assertEqual(resp.status_code, 400)
        self.assertIn("headline", resp.json())
        self.assertIsNone(HeroSection.load().published_data)

    def test_unknown_field_and_invalid_data_rejected(self):
        resp = self.member_client.put(f"{BASE}hero/", {"headline": "x", "bogus": 1}, format="json")
        self.assertEqual(resp.status_code, 400)
        resp = self.member_client.put(f"{BASE}hero/", {"cta_url": "javascript:alert(1)"}, format="json")
        self.assertEqual(resp.status_code, 400)

    def test_unknown_path_is_404(self):
        self.assertEqual(self.member_client.get(f"{BASE}nope/").status_code, 404)

    def test_stale_expected_revision_returns_409(self):
        rev = self.member_client.get(f"{BASE}hero/").json()["revision"]
        ok = self.member_client.put(
            f"{BASE}hero/", {"headline": "A", "expected_revision": rev}, format="json"
        )
        self.assertEqual(ok.status_code, 200)
        stale = self.member_client.put(
            f"{BASE}hero/", {"headline": "B", "expected_revision": rev}, format="json"
        )
        self.assertEqual(stale.status_code, 409)
        self.assertEqual(stale.json()["current_revision"], rev + 1)
        self.assertEqual(HeroSection.load().draft_data["headline"], "A")

    def test_stale_publish_revision_returns_409(self):
        self.member_client.put(f"{BASE}hero/", {"headline": "A"}, format="json")
        rev = HeroSection.load().revision
        resp = self.admin_client.post(f"{BASE}hero/publish/", {"revision": rev - 1}, format="json")
        self.assertEqual(resp.status_code, 409)
        self.assertIsNone(HeroSection.load().published_data)
        resp = self.admin_client.post(f"{BASE}hero/publish/", {"revision": rev}, format="json")
        self.assertEqual(resp.status_code, 200)

    def test_invalid_expected_revision_is_400(self):
        resp = self.member_client.put(
            f"{BASE}hero/", {"headline": "A", "expected_revision": "x"}, format="json"
        )
        self.assertEqual(resp.status_code, 400)


class ServiceApiTests(ApiTestBase):
    url = BASE + "services/"

    def make_service(self, client=None, **overrides):
        resp = (client or self.member_client).post(
            self.url, {**SERVICE, **overrides}, format="json"
        )
        self.assertEqual(resp.status_code, 201, resp.content)
        return resp.json()

    def test_create_is_draft_only_and_listed(self):
        created = self.make_service()
        self.assertIsNone(created["published"])
        self.assertEqual(created["draft"]["title"], "Web")
        listing = self.member_client.get(self.url)
        self.assertEqual(listing.status_code, 200)
        self.assertEqual([s["id"] for s in listing.json()], [created["id"]])
        detail = self.member_client.get(f"{self.url}{created['id']}/")
        self.assertEqual(detail.status_code, 200)

    def test_put_and_patch_update_draft_only_with_sentinel(self):
        created = self.make_service()
        sid = created["id"]
        self.assertEqual(self.admin_client.post(f"{self.url}{sid}/publish/").status_code, 200)
        put = self.member_client.put(
            f"{self.url}{sid}/", {**SERVICE, "title": "SENTINEL"}, format="json"
        )
        self.assertEqual(put.status_code, 200)
        self.assertEqual(put.json()["draft"]["title"], "SENTINEL")
        self.assertEqual(put.json()["published"]["title"], "Web")
        patch = self.member_client.patch(f"{self.url}{sid}/", {"description": "New"}, format="json")
        self.assertEqual(patch.json()["draft"]["title"], "SENTINEL")
        self.assertEqual(patch.json()["draft"]["description"], "New")
        self.assertEqual(patch.json()["published"]["description"], "Websites")
        self.assertEqual(patch.json()["state"], "modified")

    def test_unpublish_clears_live_copy_keeps_draft(self):
        sid = self.make_service()["id"]
        self.admin_client.post(f"{self.url}{sid}/publish/")
        resp = self.admin_client.post(f"{self.url}{sid}/unpublish/")
        self.assertEqual(resp.status_code, 200)
        self.assertIsNone(resp.json()["published"])
        self.assertEqual(resp.json()["draft"]["title"], "Web")
        self.assertEqual(self.member_client.post(f"{self.url}{sid}/unpublish/").status_code, 403)

    def test_permissions_member_publisher_anonymous(self):
        sid = self.make_service()["id"]
        self.assertEqual(self.anon.get(self.url).status_code, 401)
        self.assertEqual(self.anon.post(self.url, SERVICE, format="json").status_code, 401)
        self.assertEqual(self.member_client.post(f"{self.url}{sid}/publish/").status_code, 403)
        self.assertEqual(self.member_client.delete(f"{self.url}{sid}/").status_code, 403)
        self.assertEqual(self.member_client.post(f"{self.url}publish-all/").status_code, 403)
        self.assertEqual(self.anon.post(f"{self.url}publish-all/").status_code, 401)
        self.assertEqual(self.admin_client.post(f"{self.url}{sid}/publish/").status_code, 200)
        self.assertEqual(self.admin_client.delete(f"{self.url}{sid}/").status_code, 204)
        self.assertFalse(Service.objects.filter(pk=sid).exists())

    def test_member_can_reorder(self):
        a, b = self.make_service()["id"], self.make_service(title="B")["id"]
        resp = self.member_client.post(self.url + "reorder/", {"ids": [b, a]}, format="json")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual([s["id"] for s in resp.json()], [b, a])

    def test_unknown_service_and_inactive_user(self):
        for method, suffix in (("get", ""), ("put", ""), ("patch", ""), ("delete", ""),
                               ("post", "publish/"), ("post", "unpublish/")):
            with self.subTest(method=method, suffix=suffix):
                resp = getattr(self.admin_client, method)(f"{self.url}9999/{suffix}", {}, format="json")
                self.assertEqual(resp.status_code, 404)
        sid = self.make_service()["id"]
        client = self.client_for(self.admin)
        self.admin.is_active = False
        self.admin.save()
        self.assertEqual(client.get(f"{self.url}{sid}/").status_code, 401)
        self.assertEqual(client.post(f"{self.url}publish-all/").status_code, 401)

    def test_stale_revision_409_on_update_and_publish(self):
        created = self.make_service()
        sid, rev = created["id"], created["revision"]
        self.member_client.patch(f"{self.url}{sid}/", {"title": "T2"}, format="json")
        resp = self.member_client.patch(
            f"{self.url}{sid}/", {"title": "T3", "expected_revision": rev}, format="json"
        )
        self.assertEqual(resp.status_code, 409)
        self.assertEqual(resp.json()["current_revision"], rev + 1)
        resp = self.admin_client.post(f"{self.url}{sid}/publish/", {"revision": rev}, format="json")
        self.assertEqual(resp.status_code, 409)
        self.assertEqual(Service.objects.get(pk=sid).draft_data["title"], "T2")

    def test_reorder_sets_order_and_validates_ids(self):
        ids = [self.make_service(title=f"S{i}", order=i)["id"] for i in range(3)]
        resp = self.member_client.post(self.url + "reorder/", {"ids": ids[::-1]}, format="json")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual([s["id"] for s in resp.json()], ids[::-1])
        self.assertEqual([s["draft"]["order"] for s in resp.json()], [0, 1, 2])
        self.assertEqual([s["id"] for s in self.member_client.get(self.url).json()], ids[::-1])
        for bad in ([ids[0]], ids + [ids[0]], ids + [99999], "nope"):
            with self.subTest(bad=bad):
                resp = self.member_client.post(self.url + "reorder/", {"ids": bad}, format="json")
                self.assertEqual(resp.status_code, 400)

    def test_reorder_does_not_touch_published(self):
        a = self.make_service(order=0)["id"]
        b = self.make_service(title="B", order=1)["id"]
        self.admin_client.post(self.url + "publish-all/")
        self.member_client.post(self.url + "reorder/", {"ids": [b, a]}, format="json")
        self.assertEqual(Service.objects.get(pk=a).published_data["order"], 0)
        self.assertEqual(Service.objects.get(pk=b).published_data["order"], 1)

    def test_publish_all_publishes_every_service(self):
        ids = [self.make_service(title=f"S{i}", order=i)["id"] for i in range(2)]
        resp = self.admin_client.post(self.url + "publish-all/")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual([s["id"] for s in resp.json()], ids)
        self.assertTrue(all(s["state"] == "published" for s in resp.json()))

    def test_publish_all_400_lists_per_service_errors_and_publishes_nothing(self):
        good = self.make_service()["id"]
        bad = self.make_service(title="", description="")["id"]
        resp = self.admin_client.post(self.url + "publish-all/")
        self.assertEqual(resp.status_code, 400)
        errors = resp.json()["services"]
        self.assertEqual(set(errors), {str(bad)})
        self.assertIn("title", errors[str(bad)])
        self.assertIn("description", errors[str(bad)])
        self.assertIsNone(Service.objects.get(pk=good).published_data)

    def test_service_cap_of_50(self):
        Service.objects.bulk_create(
            [Service(draft_data={**SERVICE, "order": i}) for i in range(MAX_SERVICES)]
        )
        resp = self.member_client.post(self.url, SERVICE, format="json")
        self.assertEqual(resp.status_code, 400)
        self.assertEqual(Service.objects.count(), MAX_SERVICES)
        # Deleting one frees a slot.
        self.admin_client.delete(f"{self.url}{Service.objects.first().pk}/")
        self.assertEqual(self.member_client.post(self.url, SERVICE, format="json").status_code, 201)

    def test_invalid_service_data_rejected(self):
        resp = self.member_client.post(self.url, {**SERVICE, "extra": 1}, format="json")
        self.assertEqual(resp.status_code, 400)
        resp = self.member_client.post(self.url, {**SERVICE, "order": -1}, format="json")
        self.assertEqual(resp.status_code, 400)


@override_settings(MEDIA_ROOT=_MEDIA_ROOT)
class LogoApiTests(ApiTestBase):
    url = BASE + "site-settings/logo/"

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(_MEDIA_ROOT, ignore_errors=True)

    def post(self, upload, client=None):
        return (client or self.member_client).post(self.url, {"logo": upload}, format="multipart")

    def test_upload_sets_draft_logo_only(self):
        resp = self.post(png_upload())
        self.assertEqual(resp.status_code, 200, resp.content)
        body = resp.json()
        self.assertTrue(body["draft"]["logo_url"])
        self.assertIsNone(body["published"])
        row = SiteSettings.load()
        self.assertTrue(row.draft_logo)
        self.assertFalse(row.published_logo)

    def test_publish_copies_logo_and_new_upload_leaves_published_logo(self):
        self.member_client.put(f"{BASE}site-settings/", SECTIONS["site-settings"][1], format="json")
        self.post(png_upload())
        self.admin_client.post(f"{BASE}site-settings/publish/")
        published = SiteSettings.load().published_logo.name
        self.assertTrue(published)
        self.post(png_upload())
        row = SiteSettings.load()
        self.assertEqual(row.published_logo.name, published)
        self.assertNotEqual(row.draft_logo.name, published)

    def test_delete_clears_draft_logo(self):
        self.post(png_upload())
        resp = self.member_client.delete(self.url)
        self.assertEqual(resp.status_code, 200)
        self.assertIsNone(resp.json()["draft"]["logo_url"])
        self.assertFalse(SiteSettings.load().draft_logo)

    def test_anonymous_rejected(self):
        self.assertEqual(self.post(png_upload(), client=self.anon).status_code, 401)
        self.assertEqual(self.anon.delete(self.url).status_code, 401)

    @override_settings(LOGO_MAX_BYTES=10)
    def test_too_large_rejected(self):
        resp = self.post(png_upload())
        self.assertEqual(resp.status_code, 400)
        self.assertIn("logo", resp.json())
        self.assertFalse(SiteSettings.load().draft_logo)

    def test_non_image_content_rejected(self):
        upload = SimpleUploadedFile("logo.png", b"not an image at all", content_type="image/png")
        resp = self.post(upload)
        self.assertEqual(resp.status_code, 400)
        self.assertIn("logo", resp.json())

    def test_svg_rejected(self):
        svg = b'<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'
        resp = self.post(SimpleUploadedFile("logo.svg", svg, content_type="image/svg+xml"))
        self.assertEqual(resp.status_code, 400)
        self.assertIn("logo", resp.json())

    def test_bad_extension_rejected(self):
        resp = self.post(png_upload(name="logo.exe"))
        self.assertEqual(resp.status_code, 400)
        self.assertIn("logo", resp.json())

    def test_missing_file_rejected(self):
        resp = self.member_client.post(self.url, {}, format="multipart")
        self.assertEqual(resp.status_code, 400)
