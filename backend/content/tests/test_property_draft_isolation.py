"""Property test for draft isolation.
Feature: content-landing-page-management, Property 1: Draft isolation
**Validates: Requirements 4.1, 4.2**
"""
from django.core.cache import cache
import io
import shutil
import tempfile

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from hypothesis import HealthCheck, given, settings, strategies as st
from hypothesis.extra.django import TestCase
from PIL import Image
from rest_framework.test import APIClient

from accounts.models import Role
from content import services
from content.models import AboutSection, HeroSection, Service, SiteSettings, TeamSectionIntro

_MEDIA_ROOT = tempfile.mkdtemp(prefix="lp-isolation-tests-")
BASE = "/api/admin/content/"
SECTIONS = {
    "site-settings": (SiteSettings, "team_name"),
    "hero": (HeroSection, "headline"),
    "about": (AboutSection, "intro"),
    "team-section": (TeamSectionIntro, "heading"),
}
BASELINE = {
    SiteSettings: {"team_name": "Live", "contact_email": "live@example.com"},
    HeroSection: {"headline": "Live headline"},
    AboutSection: {"intro": "Live intro"},
    TeamSectionIntro: {"heading": "Live heading"},
}

_text = st.text(alphabet="abcdefghijklmnopqrstuvwxyz0123456789 ", min_size=1, max_size=30).filter(
    lambda s: s.strip()
)


def _png(color):
    buf = io.BytesIO()
    Image.new("RGB", (8, 8), color).save(buf, format="PNG")
    return SimpleUploadedFile("logo.png", buf.getvalue(), content_type="image/png")


_ops = st.one_of(
    st.tuples(st.just("write"), st.sampled_from(sorted(SECTIONS)), st.sampled_from(["put", "patch"]), _text),
    st.tuples(st.just("logo"), st.sampled_from(["red", "green", "blue"])),
    st.tuples(st.just("logo_clear")),
    st.tuples(st.just("service_create"), _text),
    st.tuples(st.just("service_edit"), _text, st.booleans()),
    st.tuples(st.just("reorder"), st.randoms(use_true_random=False)),
)


def _published_state():
    state = {}
    for model in (SiteSettings, HeroSection, AboutSection, TeamSectionIntro):
        row = model.objects.get(pk=model.load().pk)
        state[model.__name__] = (
            row.published_data, row.published_at, row.published_by_id, row.state,
        )
    state["logo"] = SiteSettings.load().published_logo.name or ""
    state["services"] = {
        s.pk: (s.published_data, s.published_at, s.published_by_id)
        for s in Service.objects.filter(published_data__isnull=False)
    }
    return state


@override_settings(MEDIA_ROOT=_MEDIA_ROOT)
class DraftIsolationPropertyTests(TestCase):
    def setUp(self):
        cache.clear()

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(_MEDIA_ROOT, ignore_errors=True)

    @settings(
        max_examples=25, deadline=None,
        suppress_health_check=[HealthCheck.too_slow, HealthCheck.differing_executors],
    )
    @given(ops=st.lists(_ops, min_size=1, max_size=8))
    def test_draft_writes_leave_published_untouched(self, ops):
        User = get_user_model()
        user, _ = User.objects.get_or_create(
            email="iso-admin@example.com",
            defaults={"full_name": "Iso", "role": Role.ADMIN},
        )
        client = APIClient()
        client.force_authenticate(user)

        # Baseline: everything published, including a logo and two services.
        for model, data in BASELINE.items():
            services.update_draft(model, model.load(), data, user, partial=False)
        with self.captureOnCommitCallbacks(execute=True):
            services.set_draft_logo(user, _png("black"))
            for model in BASELINE:
                services.publish_section(model, model.load().pk, user)
            for i in range(2):
                svc = services.create_service(
                    {"title": f"S{i}", "description": "d", "order": i}, user
                )
                services.publish_section(Service, svc.pk, user)
        before = _published_state()
        self.assertTrue(before["logo"])

        for op in ops:
            kind = op[0]
            if kind == "write":
                _, key, method, value = op
                field = SECTIONS[key][1]
                resp = getattr(client, method)(f"{BASE}{key}/", {field: value}, format="json")
                if method == "put" and key == "site-settings":
                    self.assertIn(resp.status_code, (200, 400))
                else:
                    self.assertEqual(resp.status_code, 200, resp.content)
            elif kind == "logo":
                with self.captureOnCommitCallbacks(execute=True):
                    resp = client.post(
                        f"{BASE}site-settings/logo/", {"logo": _png(op[1])}, format="multipart"
                    )
                self.assertEqual(resp.status_code, 200, resp.content)
            elif kind == "logo_clear":
                with self.captureOnCommitCallbacks(execute=True):
                    resp = client.delete(f"{BASE}site-settings/logo/")
                self.assertEqual(resp.status_code, 200, resp.content)
            elif kind == "service_create":
                resp = client.post(
                    f"{BASE}services/", {"title": op[1], "description": "x"}, format="json"
                )
                self.assertEqual(resp.status_code, 201, resp.content)
            elif kind == "service_edit":
                svc = Service.objects.order_by("id").first()
                resp = getattr(client, "put" if op[2] else "patch")(
                    f"{BASE}services/{svc.pk}/",
                    {"title": op[1], "description": "y"}, format="json",
                )
                self.assertEqual(resp.status_code, 200, resp.content)
            else:
                ids = list(Service.objects.values_list("id", flat=True))
                op[1].shuffle(ids)
                resp = client.post(f"{BASE}services/reorder/", {"ids": ids}, format="json")
                self.assertEqual(resp.status_code, 200, resp.content)

        after = _published_state()
        before_services = before.pop("services")
        after_services = after.pop("services")
        # Existing published services are unchanged; new services are unpublished.
        self.assertEqual(
            {pk: v for pk, v in after_services.items() if pk in before_services},
            before_services,
        )
        self.assertEqual(set(after_services), set(before_services))
        # state may become "modified"; compare the published copy fields only.
        for key in before:
            if key == "logo":
                self.assertEqual(after[key], before[key])
            else:
                self.assertEqual(after[key][:3], before[key][:3], key)
