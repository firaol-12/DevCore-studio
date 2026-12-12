import shutil
import tempfile
from io import BytesIO

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from PIL import Image
from rest_framework.test import APIClient

from accounts.models import Role
from profiles.models import MemberProfile
from projects.models import Project

User = get_user_model()
MEDIA_DIR = tempfile.mkdtemp(prefix="lp-test-media-")

LIST_KEYS = {
    "slug", "title", "type", "short_description", "status", "is_featured",
    "cover_image", "technologies",
}
DETAIL_KEYS = LIST_KEYS | {
    "description", "demo_url", "repo_url", "images", "contributors",
    "created_at", "updated_at",
}
ACTIONS = ["publish", "unpublish", "archive", "unarchive", "feature", "unfeature"]


def png(name="a.png"):
    buf = BytesIO()
    Image.new("RGB", (8, 8), "blue").save(buf, format="PNG")
    return SimpleUploadedFile(name, buf.getvalue(), content_type="image/png")


def user(email, role=Role.MEMBER, name="Some One", active=True):
    return User.objects.create_user(
        email=email, password="pw-123456-xyz", full_name=name, role=role, is_active=active
    )


def project(title="Alpha", creator=None, **flags):
    return Project.objects.create(title=title, created_by=creator, **flags)


@override_settings(MEDIA_ROOT=MEDIA_DIR)
class Base(TestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA_DIR, ignore_errors=True)

    def setUp(self):
        self.admin = user("admin@example.com", Role.ADMIN, "Ada Admin")
        self.alice = user("alice@example.com", name="Alice A")
        self.bob = user("bob@example.com", name="Bob B")
        self.client = APIClient()

    def login(self, u):
        self.client.force_authenticate(u)

    @staticmethod
    def url(p, action=""):
        return f"/api/admin/projects/{p.pk}/{action + '/' if action else ''}"


class PublicVisibilityTests(Base):
    list_url = "/api/public/projects/"

    def slugs(self, **params):
        r = self.client.get(self.list_url, params)
        self.assertEqual(r.status_code, 200)
        return [p["slug"] for p in r.data]

    def test_only_public_unarchived_projects_are_visible(self):
        project("Draft")
        project("Live", is_public=True)
        project("Old", is_public=True, is_archived=True)
        project("Old Draft", is_archived=True)
        self.assertEqual(self.slugs(), ["live"])
        self.assertEqual(self.client.get("/api/public/projects/live/").status_code, 200)
        for hidden in ("draft", "old", "old-draft"):
            r = self.client.get(f"/api/public/projects/{hidden}/")
            self.assertEqual(r.status_code, 404, hidden)

    def test_unpublishing_or_archiving_removes_from_public(self):
        p = project("Live", is_public=True)
        self.assertEqual(self.slugs(), ["live"])
        self.login(self.admin)
        self.client.post(self.url(p, "unpublish"))
        self.assertEqual(self.slugs(), [])
        self.client.post(self.url(p, "publish"))
        self.assertEqual(self.slugs(), ["live"])
        self.client.post(self.url(p, "archive"))
        self.assertEqual(self.slugs(), [])
        self.assertEqual(self.client.get("/api/public/projects/live/").status_code, 404)

    def test_filters(self):
        project("A", type="project", is_public=True, is_featured=True)
        project("B", type="product", is_public=True)
        project("C", type="product", is_public=True, is_featured=True)
        project("D", type="product", is_featured=True)  # draft: never listed
        self.assertCountEqual(self.slugs(type="product"), ["b", "c"])
        self.assertCountEqual(self.slugs(featured="true"), ["a", "c"])
        self.assertEqual(self.slugs(type="product", featured="true"), ["c"])
        self.assertCountEqual(self.slugs(featured="false"), ["b"])
        self.assertEqual(self.client.get(self.list_url, {"type": "nope"}).status_code, 400)
        self.assertEqual(self.client.get(self.list_url, {"featured": "maybe"}).status_code, 400)

    def test_payloads_are_whitelisted_and_hide_private_fields(self):
        p = project("Live", creator=self.alice, is_public=True)
        pub = MemberProfile.objects.get(user=self.alice)
        pub.is_public = True
        pub.save()
        p.contributors.add(pub)
        self.assertEqual(set(self.client.get(self.list_url).data[0]), LIST_KEYS)
        detail = self.client.get("/api/public/projects/live/").data
        self.assertEqual(set(detail), DETAIL_KEYS)
        blob = str(detail)
        for secret in ("alice@example.com", "created_by", "is_public", "is_archived"):
            self.assertNotIn(secret, blob)

    def test_private_or_inactive_contributors_are_not_shown(self):
        p = project("Live", is_public=True)
        carol = user("carol@example.com", name="Carol C")
        dave = user("dave@example.com", name="Dave D")
        visible = MemberProfile.objects.get(user=self.alice)
        hidden = MemberProfile.objects.get(user=self.bob)
        MemberProfile.objects.filter(user__in=[self.alice, carol, dave]).update(is_public=True)
        dave.is_active = False
        dave.save()
        p.contributors.add(visible, hidden, MemberProfile.objects.get(user=carol),
                           MemberProfile.objects.get(user=dave))
        names = {c["full_name"] for c in self.client.get("/api/public/projects/live/").data["contributors"]}
        self.assertEqual(names, {"Alice A", "Carol C"})

    def test_public_endpoints_read_only_and_ignore_bad_token(self):
        project("Live", is_public=True)
        self.assertEqual(self.client.post(self.list_url, {}).status_code, 405)
        self.assertEqual(self.client.delete("/api/public/projects/live/").status_code, 405)
        r = self.client.get(self.list_url, HTTP_AUTHORIZATION="Bearer garbage")
        self.assertEqual(r.status_code, 200)


class PublicProfileProjectsTests(Base):
    def test_profile_shows_only_that_members_public_projects(self):
        profile = MemberProfile.objects.get(user=self.alice)
        MemberProfile.objects.filter(pk=profile.pk).update(is_public=True)
        other = MemberProfile.objects.get(user=self.bob)
        mine = {
            "live": project("Live", is_public=True),
            "draft": project("Draft"),
            "archived": project("Archived", is_public=True, is_archived=True),
        }
        theirs = project("Theirs", is_public=True)
        for p in mine.values():
            p.contributors.add(profile)
        theirs.contributors.add(other)
        r = self.client.get(f"/api/public/team/{profile.slug}/")
        self.assertEqual(r.status_code, 200)
        self.assertEqual([p["slug"] for p in r.data["projects"]], ["live"])
        self.assertEqual(set(r.data["projects"][0]), LIST_KEYS)

    def test_profile_with_no_projects_has_empty_list(self):
        profile = MemberProfile.objects.get(user=self.alice)
        MemberProfile.objects.filter(pk=profile.pk).update(is_public=True)
        r = self.client.get(f"/api/public/team/{profile.slug}/")
        self.assertEqual(r.data["projects"], [])


class PublishPermissionTests(Base):
    def test_members_and_anonymous_cannot_use_visibility_actions(self):
        p = project("Live", creator=self.alice, is_public=True)
        for action in ACTIONS:
            self.client.force_authenticate(None)
            self.assertEqual(self.client.post(self.url(p, action)).status_code, 401, action)
            self.login(self.alice)  # even the creator
            self.assertEqual(self.client.post(self.url(p, action)).status_code, 403, action)
        p.refresh_from_db()
        self.assertEqual((p.is_public, p.is_featured, p.is_archived), (True, False, False))

    def test_admin_can_use_every_action(self):
        p = project("P", creator=self.alice)
        self.login(self.admin)
        for action, flag, expected in [
            ("publish", "is_public", True), ("unpublish", "is_public", False),
            ("feature", "is_featured", True), ("unfeature", "is_featured", False),
            ("archive", "is_archived", True), ("unarchive", "is_archived", False),
        ]:
            r = self.client.post(self.url(p, action))
            self.assertEqual(r.status_code, 200, action)
            self.assertEqual(r.data[flag], expected, action)

    def test_actions_are_idempotent(self):
        p = project("P")
        self.login(self.admin)
        for _ in range(2):
            self.assertEqual(self.client.post(self.url(p, "publish")).status_code, 200)

    def test_cannot_publish_archived_project(self):
        p = project("P", is_archived=True)
        self.login(self.admin)
        self.assertEqual(self.client.post(self.url(p, "publish")).status_code, 400)

    def test_archive_clears_public_and_featured(self):
        p = project("P", is_public=True, is_featured=True)
        self.login(self.admin)
        self.client.post(self.url(p, "archive"))
        p.refresh_from_db()
        self.assertEqual((p.is_public, p.is_featured, p.is_archived), (False, False, True))

    def test_member_cannot_set_visibility_flags_via_create_or_update(self):
        self.login(self.alice)
        r = self.client.post("/api/admin/projects/", {
            "title": "Sneaky", "is_public": True, "is_featured": True, "is_archived": False,
        }, format="json")
        self.assertEqual(r.status_code, 201, r.content)
        self.assertEqual((r.data["is_public"], r.data["is_featured"]), (False, False))
        p = Project.objects.get(pk=r.data["id"])
        r = self.client.patch(self.url(p), {"is_public": True, "is_featured": True}, format="json")
        self.assertEqual(r.status_code, 200)
        p.refresh_from_db()
        self.assertEqual((p.is_public, p.is_featured), (False, False))
        self.assertEqual(self.client.get("/api/public/projects/").data, [])


class AdminCrudTests(Base):
    list_url = "/api/admin/projects/"

    def test_requires_authentication(self):
        self.assertEqual(self.client.get(self.list_url).status_code, 401)
        self.assertEqual(self.client.post(self.list_url, {"title": "x"}).status_code, 401)

    def test_member_creates_with_relations(self):
        self.login(self.alice)
        contributor = MemberProfile.objects.get(user=self.bob)
        r = self.client.post(self.list_url, {
            "title": "My App", "type": "product", "short_description": "Short",
            "description": "Long", "status": "completed",
            "demo_url": "https://demo.example", "repo_url": "https://github.com/x/y",
            "technologies": ["Django", "django", " React "],
            "contributors": [contributor.pk],
        }, format="json")
        self.assertEqual(r.status_code, 201, r.content)
        self.assertEqual(r.data["slug"], "my-app")
        self.assertEqual(r.data["created_by"], self.alice.pk)
        self.assertEqual(r.data["technologies"], ["Django", "React"])
        self.assertEqual(r.data["contributors"], [contributor.pk])

    def test_slug_unique_and_stable(self):
        self.login(self.alice)
        a = self.client.post(self.list_url, {"title": "Same"}, format="json").data
        b = self.client.post(self.list_url, {"title": "Same"}, format="json").data
        self.assertEqual((a["slug"], b["slug"]), ("same", "same-2"))
        r = self.client.patch(f"{self.list_url}{a['id']}/", {"title": "Renamed", "slug": "x"}, format="json")
        self.assertEqual(r.data["slug"], "same")

    def test_validation(self):
        self.login(self.alice)
        for bad in (
            {"title": ""}, {"title": "t", "type": "service"}, {"title": "t", "status": "x"},
            {"title": "t", "demo_url": "javascript:alert(1)"},
            {"title": "t", "repo_url": "ftp://example.com/x"},
            {"title": "t", "contributors": [999999]},
        ):
            self.assertEqual(self.client.post(self.list_url, bad, format="json").status_code, 400, bad)

    def test_any_member_can_edit_any_project(self):
        p = project("Shared", creator=self.alice)
        self.login(self.bob)
        r = self.client.patch(self.url(p), {"short_description": "edited"}, format="json")
        self.assertEqual(r.status_code, 200)
        p.refresh_from_db()
        self.assertEqual(p.short_description, "edited")
        self.assertEqual(p.created_by, self.alice)

    def test_delete_limited_to_creator_or_admin(self):
        p = project("P", creator=self.alice)
        self.login(self.bob)
        self.assertEqual(self.client.delete(self.url(p)).status_code, 403)
        self.login(self.alice)
        self.assertEqual(self.client.delete(self.url(p)).status_code, 204)
        q = project("Q", creator=self.alice)
        self.login(self.admin)
        self.assertEqual(self.client.delete(self.url(q)).status_code, 204)
        orphan = project("Orphan")
        self.login(self.alice)
        self.assertEqual(self.client.delete(self.url(orphan)).status_code, 403)

    def test_list_includes_drafts_and_archived_with_filters_and_search(self):
        project("Draft Alpha", type="project")
        project("Live", is_public=True, type="product", status="completed")
        project("Gone", is_archived=True)
        self.login(self.alice)
        self.assertEqual(len(self.client.get(self.list_url).data), 3)
        self.assertEqual(len(self.client.get(self.list_url, {"is_archived": "true"}).data), 1)
        self.assertEqual(len(self.client.get(self.list_url, {"type": "product"}).data), 1)
        self.assertEqual(len(self.client.get(self.list_url, {"status": "completed"}).data), 1)
        self.assertEqual(len(self.client.get(self.list_url, {"search": "alpha"}).data), 1)
        self.assertEqual(self.client.get(self.list_url, {"is_public": "x"}).status_code, 400)

    def test_non_numeric_id_is_404(self):
        self.login(self.alice)
        self.assertEqual(self.client.get("/api/admin/projects/abc/").status_code, 404)


class ImageTests(Base):
    def test_upload_reorder_delete(self):
        p = project("P", creator=self.alice)
        self.login(self.bob)
        r = self.client.post(f"{self.url(p)}images/", {"image": png(), "order": 2}, format="multipart")
        self.assertEqual(r.status_code, 201, r.content)
        image_id = r.data["id"]
        r = self.client.patch(f"{self.url(p)}images/{image_id}/", {"order": 0}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["order"], 0)
        self.assertEqual(self.client.get(self.url(p)).data["images"][0]["id"], image_id)
        self.assertEqual(self.client.delete(f"{self.url(p)}images/{image_id}/").status_code, 204)
        self.assertEqual(p.images.count(), 0)

    def test_rejects_non_image_and_requires_auth(self):
        p = project("P")
        bad = SimpleUploadedFile("x.png", b"nope", content_type="image/png")
        self.assertEqual(
            self.client.post(f"{self.url(p)}images/", {"image": png()}, format="multipart").status_code, 401
        )
        self.login(self.alice)
        r = self.client.post(f"{self.url(p)}images/", {"image": bad}, format="multipart")
        self.assertEqual(r.status_code, 400)

    def test_image_limit_and_unknown_project(self):
        p = project("P")
        self.login(self.alice)
        for _ in range(10):
            self.client.post(f"{self.url(p)}images/", {"image": png()}, format="multipart")
        r = self.client.post(f"{self.url(p)}images/", {"image": png()}, format="multipart")
        self.assertEqual(r.status_code, 400)
        r = self.client.post("/api/admin/projects/999999/images/", {"image": png()}, format="multipart")
        self.assertEqual(r.status_code, 404)

    def test_cover_image_and_images_appear_on_public_detail(self):
        p = project("P", is_public=True)
        self.login(self.alice)
        self.client.post(f"{self.url(p)}images/", {"image": png(), "order": 1}, format="multipart")
        self.client.force_authenticate(None)
        self.assertTrue(self.client.get("/api/public/projects/")  .data[0]["cover_image"].startswith("http"))
        self.assertEqual(len(self.client.get("/api/public/projects/p/").data["images"]), 1)
