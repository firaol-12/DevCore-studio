import shutil
import tempfile
from io import BytesIO

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from PIL import Image
from rest_framework.test import APIClient

from accounts.models import Role
from profiles.models import MemberProfile, Skill

User = get_user_model()

MEDIA_DIR = tempfile.mkdtemp(prefix="lp-test-media-")

PUBLIC_LIST_KEYS = {"slug", "full_name", "title", "photo"}
PUBLIC_DETAIL_KEYS = {"slug", "full_name", "title", "bio", "photo", "skills", "social_links", "projects"}


def image_file(fmt="PNG", name="photo.png", size=(10, 10)):
    buf = BytesIO()
    Image.new("RGB", size, "red").save(buf, format=fmt)
    return SimpleUploadedFile(name, buf.getvalue(), content_type=f"image/{fmt.lower()}")


def make_user(email, role=Role.MEMBER, active=True, name="Some Name"):
    return User.objects.create_user(
        email=email, password="pw-123456-xyz", full_name=name, role=role, is_active=active
    )


def set_profile(user, **fields):
    MemberProfile.objects.filter(user=user).update(**fields)
    return MemberProfile.objects.get(user=user)


@override_settings(MEDIA_ROOT=MEDIA_DIR)
class ProfileTestBase(TestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA_DIR, ignore_errors=True)

    def setUp(self):
        self.admin = make_user("admin@example.com", Role.ADMIN, name="Ada Admin")
        self.alice = make_user("alice@example.com", name="Alice A")
        self.bob = make_user("bob@example.com", name="Bob B")
        self.client = APIClient()

    def login(self, user):
        self.client.force_authenticate(user)


class ProfileCreationTests(ProfileTestBase):
    def test_profile_created_with_unique_slug_and_private_by_default(self):
        twin = make_user("alice2@example.com", name="Alice A")
        self.assertEqual(self.alice.profile.slug, "alice-a")
        self.assertEqual(twin.profile.slug, "alice-a-2")
        self.assertFalse(self.alice.profile.is_public)


class OwnProfileTests(ProfileTestBase):
    url = "/api/admin/me/profile/"

    def test_requires_authentication(self):
        self.assertEqual(self.client.get(self.url).status_code, 401)

    def test_member_reads_and_edits_own_profile(self):
        self.login(self.alice)
        r = self.client.patch(
            self.url,
            {
                "title": "Backend Dev",
                "bio": "Hi",
                "is_public": True,
                "skills": ["Python", "python", " Django "],
                "social_links": [{"platform": "github", "url": "https://github.com/a"}],
            },
            format="json",
        )
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(r.data["skills"], ["Django", "Python"])
        self.assertEqual(r.data["social_links"][0]["platform"], "github")
        self.alice.profile.refresh_from_db()
        self.assertEqual(self.alice.profile.title, "Backend Dev")
        self.assertTrue(self.alice.profile.is_public)
        self.assertEqual(Skill.objects.count(), 2)

    def test_skills_and_links_are_replaced(self):
        self.login(self.alice)
        self.client.patch(self.url, {"skills": ["A", "B"], "social_links": [
            {"platform": "other", "url": "https://x.example"}]}, format="json")
        r = self.client.patch(self.url, {"skills": ["B"], "social_links": []}, format="json")
        self.assertEqual(r.data["skills"], ["B"])
        self.assertEqual(r.data["social_links"], [])

    def test_member_cannot_change_slug_or_display_order(self):
        self.login(self.alice)
        slug = self.alice.profile.slug
        r = self.client.patch(self.url, {"slug": "hacked", "display_order": 99}, format="json")
        self.assertEqual(r.status_code, 200)
        self.alice.profile.refresh_from_db()
        self.assertEqual(self.alice.profile.slug, slug)
        self.assertEqual(self.alice.profile.display_order, 0)

    def test_put_not_allowed(self):
        self.login(self.alice)
        self.assertEqual(self.client.put(self.url, {}, format="json").status_code, 405)

    def test_rejects_non_http_link(self):
        self.login(self.alice)
        r = self.client.patch(self.url, {"social_links": [
            {"platform": "other", "url": "javascript:alert(1)"}]}, format="json")
        self.assertEqual(r.status_code, 400)

    def test_photo_upload_valid(self):
        self.login(self.alice)
        r = self.client.patch(self.url, {"photo": image_file()}, format="multipart")
        self.assertEqual(r.status_code, 200, r.content)
        self.assertIn("/profiles/photos/", r.data["photo"])

    def test_photo_rejects_non_image(self):
        self.login(self.alice)
        bad = SimpleUploadedFile("photo.png", b"not an image", content_type="image/png")
        r = self.client.patch(self.url, {"photo": bad}, format="multipart")
        self.assertEqual(r.status_code, 400)

    def test_photo_rejects_disguised_gif(self):
        self.login(self.alice)
        r = self.client.patch(
            self.url, {"photo": image_file("GIF", "photo.png")}, format="multipart"
        )
        self.assertEqual(r.status_code, 400)

    def test_photo_rejects_bad_extension(self):
        self.login(self.alice)
        r = self.client.patch(
            self.url, {"photo": image_file("PNG", "photo.svg")}, format="multipart"
        )
        self.assertEqual(r.status_code, 400)

    @override_settings(PROFILE_PHOTO_MAX_BYTES=100)
    def test_photo_rejects_oversize(self):
        self.login(self.alice)
        r = self.client.patch(
            self.url, {"photo": image_file(size=(200, 200))}, format="multipart"
        )
        self.assertEqual(r.status_code, 400)
        self.assertIn("too large", str(r.data["photo"]).lower())


class EditingOthersTests(ProfileTestBase):
    def url(self, user):
        return f"/api/admin/members/{user.pk}/profile/"

    def test_member_cannot_edit_another_members_profile(self):
        self.login(self.alice)
        r = self.client.patch(self.url(self.bob), {"title": "pwned"}, format="json")
        self.assertEqual(r.status_code, 403)
        self.bob.profile.refresh_from_db()
        self.assertEqual(self.bob.profile.title, "")

    def test_member_cannot_edit_own_profile_through_admin_route(self):
        self.login(self.alice)
        r = self.client.patch(self.url(self.alice), {"display_order": 5}, format="json")
        self.assertEqual(r.status_code, 403)

    def test_anonymous_cannot_edit(self):
        r = self.client.patch(self.url(self.bob), {"title": "x"}, format="json")
        self.assertEqual(r.status_code, 401)

    def test_admin_can_edit_any_profile_including_display_order(self):
        self.login(self.admin)
        r = self.client.patch(
            self.url(self.bob), {"title": "Fixed", "display_order": 3}, format="json"
        )
        self.assertEqual(r.status_code, 200, r.content)
        self.bob.profile.refresh_from_db()
        self.assertEqual((self.bob.profile.title, self.bob.profile.display_order), ("Fixed", 3))

    def test_member_can_view_another_profile(self):
        self.login(self.alice)
        self.assertEqual(self.client.get(self.url(self.bob)).status_code, 200)

    def test_unknown_member_404(self):
        self.login(self.admin)
        self.assertEqual(self.client.get("/api/admin/members/999999/profile/").status_code, 404)


class DirectoryTests(ProfileTestBase):
    url = "/api/admin/members/"

    def test_requires_authentication(self):
        self.assertEqual(self.client.get(self.url).status_code, 401)

    def test_any_authenticated_user_lists_everyone_including_private(self):
        self.login(self.alice)
        r = self.client.get(self.url)
        self.assertEqual(r.status_code, 200)
        self.assertEqual(len(r.data), 3)

    def test_search_by_name_title_and_skill(self):
        set_profile(self.bob, title="Designer")
        self.bob.profile.skills.add(Skill.objects.create(name="Figma"))
        self.login(self.alice)
        for term, expected in [("bob", 1), ("designer", 1), ("figma", 1), ("nomatch", 0)]:
            r = self.client.get(self.url, {"search": term})
            self.assertEqual(len(r.data), expected, term)


class PublicTeamTests(ProfileTestBase):
    list_url = "/api/public/team/"

    def test_only_active_public_profiles_listed(self):
        carol = make_user("carol@example.com", name="Carol C")
        dave = make_user("dave@example.com", active=False, name="Dave D")
        set_profile(self.alice, is_public=True)
        set_profile(carol, is_public=False)
        set_profile(dave, is_public=True)  # public flag but account inactive
        r = self.client.get(self.list_url)
        self.assertEqual(r.status_code, 200)
        self.assertEqual([p["slug"] for p in r.data], ["alice-a"])

    def test_private_and_inactive_never_reachable_by_slug(self):
        cases = [(True, False), (False, True), (False, False)]
        for i, (public, active) in enumerate(cases):
            user = make_user(f"u{i}@example.com", active=active, name=f"Hidden {i}")
            profile = set_profile(user, is_public=public)
            self.assertEqual(self.client.get(f"/api/public/team/{profile.slug}/").status_code, 404)
            self.assertNotIn(profile.slug, str(self.client.get(self.list_url).data))

    def test_deactivated_member_disappears(self):
        set_profile(self.alice, is_public=True)
        self.assertEqual(len(self.client.get(self.list_url).data), 1)
        self.alice.is_active = False
        self.alice.save()
        self.assertEqual(self.client.get(self.list_url).data, [])
        self.assertEqual(self.client.get("/api/public/team/alice-a/").status_code, 404)

    def test_public_payload_has_only_whitelisted_fields(self):
        profile = set_profile(self.alice, is_public=True, title="Dev", bio="Bio", display_order=4)
        profile.skills.add(Skill.objects.create(name="Python"))
        profile.social_links.create(platform="github", url="https://github.com/a")
        listing = self.client.get(self.list_url).data[0]
        detail = self.client.get("/api/public/team/alice-a/").data
        self.assertEqual(set(listing), PUBLIC_LIST_KEYS)
        self.assertEqual(set(detail), PUBLIC_DETAIL_KEYS)
        self.assertEqual(detail["skills"], ["Python"])
        blob = str(listing) + str(detail)
        for secret in ("alice@example.com", "member", "is_active"):
            self.assertNotIn(secret, blob)

    def test_public_endpoints_are_read_only_and_anonymous(self):
        set_profile(self.alice, is_public=True)
        self.assertEqual(self.client.post(self.list_url, {}).status_code, 405)
        self.assertEqual(self.client.patch("/api/public/team/alice-a/", {}).status_code, 405)
        self.assertEqual(self.client.delete("/api/public/team/alice-a/").status_code, 405)
        # A bad Authorization header must not break the public endpoint.
        r = self.client.get(self.list_url, HTTP_AUTHORIZATION="Bearer garbage")
        self.assertEqual(r.status_code, 200)

    def test_ordering(self):
        set_profile(self.alice, is_public=True, display_order=2)
        set_profile(self.bob, is_public=True, display_order=1)
        self.assertEqual(
            [p["slug"] for p in self.client.get(self.list_url).data], ["bob-b", "alice-a"]
        )
