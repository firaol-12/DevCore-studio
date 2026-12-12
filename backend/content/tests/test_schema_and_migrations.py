"""Schema generation and migration consistency checks (Requirements 16.3, 16.4)."""
from io import StringIO

from django.core.cache import cache
from django.core.management import call_command
from django.test import TestCase


class SchemaAndMigrationTests(TestCase):
    def setUp(self):
        cache.clear()

    def test_spectacular_fail_on_warn_passes(self):
        out = StringIO()
        err = StringIO()
        call_command("spectacular", fail_on_warn=True, file=None, stdout=out, stderr=err)
        schema = out.getvalue()
        self.assertIn("openapi", schema)
        self.assertIn("/api/admin/content/", schema)
        self.assertIn("/api/public/", schema)

    def test_makemigrations_check_reports_no_changes(self):
        out = StringIO()
        try:
            call_command("makemigrations", check=True, dry_run=True, stdout=out, stderr=StringIO())
        except SystemExit as exc:
            self.fail(f"Pending model changes: {out.getvalue()} (exit {exc.code})")
