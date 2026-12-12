from django.core.cache import cache
from django.test import TestCase
from rest_framework.test import APIClient
from accounts.models import User
from projects.models import Project

class T(TestCase):
    def setUp(self):
        cache.clear()

    def test_it(self):
        u = User.objects.create_user(email="a@x.com", password="pw12345678!Aa")
        c = APIClient()
        self.assertEqual(c.get("/api/admin/overview/").status_code, 401)
        c.force_authenticate(u)
        Project.objects.create(title="a", is_public=True)
        Project.objects.create(title="b", is_archived=True)
        r = c.get("/api/admin/overview/")
        self.assertEqual(r.status_code, 200, r.content)
        d = r.json()
        self.assertEqual(d["projects"]["total"], 2)
        self.assertEqual(d["content"]["total"], 4)
        self.assertEqual(d["content"]["unpublished"], 4)
        r = c.get("/api/admin/content/preview/")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r["Cache-Control"], "no-store")
