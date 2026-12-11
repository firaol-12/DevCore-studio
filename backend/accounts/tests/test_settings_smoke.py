"""Smoke and settings tests for the project configuration.

Validates: Requirements 1.3, 1.4, 1.5, 2.3, 2.4, 2.5, 13.2, 13.3
"""
import json
import os
import re
import subprocess
import sys
from pathlib import Path

from django.conf import settings
from django.test import SimpleTestCase

BASE_DIR = Path(__file__).resolve().parent.parent.parent

REQUIRED_VARS = {
    "SECRET_KEY": "s3cret",
    "DATABASE_URL": "sqlite:///:memory:",
    "FRONTEND_BASE_URL": "http://frontend.test",
}


def run_settings(env_overrides, drop=()):
    """Import backend.settings in a fresh interpreter and dump selected values."""
    env = {k: v for k, v in os.environ.items() if k not in drop}
    for key in ("DJANGO_SETTINGS_MODULE", "DEBUG"):
        env.pop(key, None)
    env.update(env_overrides)
    code = (
        "import json, backend.settings as s;"
        "print(json.dumps({k: getattr(s, k, None) for k in ("
        "'SESSION_COOKIE_SECURE','CSRF_COOKIE_SECURE','SECURE_SSL_REDIRECT',"
        "'SECURE_HSTS_SECONDS','SECURE_PROXY_SSL_HEADER')}))"
    )
    return subprocess.run(
        [sys.executable, "-c", code],
        cwd=BASE_DIR,
        env=env,
        capture_output=True,
        text=True,
    )


class InstalledConfigTests(SimpleTestCase):
    def test_installed_apps(self):
        for app in (
            "rest_framework",
            "rest_framework_simplejwt.token_blacklist",
            "corsheaders",
            "drf_spectacular",
            "accounts",
        ):
            self.assertIn(app, settings.INSTALLED_APPS)

    def test_middleware(self):
        mw = settings.MIDDLEWARE
        self.assertIn("corsheaders.middleware.CorsMiddleware", mw)
        self.assertIn("whitenoise.middleware.WhiteNoiseMiddleware", mw)
        self.assertLess(
            mw.index("corsheaders.middleware.CorsMiddleware"),
            mw.index("django.middleware.common.CommonMiddleware"),
        )

    def test_auth_user_model(self):
        self.assertEqual(settings.AUTH_USER_MODEL, "accounts.User")

    def test_wsgi_application_imports(self):
        from backend.wsgi import application

        self.assertTrue(callable(application))


class ProjectFilesTests(SimpleTestCase):
    def test_env_example_lists_every_variable_read(self):
        source = (BASE_DIR / "backend" / "settings.py").read_text()
        read_vars = set(re.findall(r'env(?:\.\w+)?\(\s*"([A-Z_]+)"', source))
        self.assertTrue(read_vars)
        example = (BASE_DIR / ".env.example").read_text()
        listed = set(re.findall(r"^([A-Z_]+)=", example, re.MULTILINE))
        self.assertEqual(read_vars - listed, set())

    def test_gitignore_contains_env(self):
        lines = (BASE_DIR / ".gitignore").read_text().splitlines()
        self.assertIn(".env", [line.strip() for line in lines])

    def test_procfile_uses_gunicorn(self):
        self.assertIn("gunicorn", (BASE_DIR / "Procfile").read_text())


class SubprocessSettingsTests(SimpleTestCase):
    def test_missing_secret_key_names_variable(self):
        env = {k: v for k, v in REQUIRED_VARS.items() if k != "SECRET_KEY"}
        result = run_settings(env, drop=("SECRET_KEY",))
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("ImproperlyConfigured", result.stderr)
        self.assertIn("SECRET_KEY", result.stderr)

    def test_missing_database_url_names_variable(self):
        env = {k: v for k, v in REQUIRED_VARS.items() if k != "DATABASE_URL"}
        result = run_settings(env, drop=("DATABASE_URL",))
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("ImproperlyConfigured", result.stderr)
        self.assertIn("DATABASE_URL", result.stderr)

    def test_security_flags_when_debug_false(self):
        result = run_settings({**REQUIRED_VARS, "DEBUG": "False"})
        self.assertEqual(result.returncode, 0, result.stderr)
        values = json.loads(result.stdout)
        self.assertIs(values["SESSION_COOKIE_SECURE"], True)
        self.assertIs(values["CSRF_COOKIE_SECURE"], True)
        self.assertIs(values["SECURE_SSL_REDIRECT"], True)
        self.assertGreater(values["SECURE_HSTS_SECONDS"], 0)
        self.assertEqual(
            values["SECURE_PROXY_SSL_HEADER"], ["HTTP_X_FORWARDED_PROTO", "https"]
        )

    def test_security_flags_off_when_debug_true(self):
        result = run_settings({**REQUIRED_VARS, "DEBUG": "True"})
        self.assertEqual(result.returncode, 0, result.stderr)
        values = json.loads(result.stdout)
        self.assertIsNone(values["SECURE_SSL_REDIRECT"])
