"""Settings used by the automated tests.

Run with: ``python manage.py test --settings=backend.test_settings``
(``manage.py`` may also be pointed at it via DJANGO_SETTINGS_MODULE).

Values already present in the environment are kept; the defaults below only
fill the required variables so the test run needs no ``.env`` file.
"""
import os

os.environ.setdefault("SECRET_KEY", "test-secret-key-not-for-production")
os.environ.setdefault("DATABASE_URL", "sqlite:///:memory:")
os.environ.setdefault("FRONTEND_BASE_URL", "http://frontend.test")
os.environ.setdefault("DEBUG", "True")

from .settings import *  # noqa: E402,F401,F403

EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]

# Keep the test client on plain HTTP regardless of the DEBUG value.
SECURE_SSL_REDIRECT = False
SESSION_COOKIE_SECURE = False
CSRF_COOKIE_SECURE = False
SECURE_HSTS_SECONDS = 0

# Avoid requiring a collectstatic run during tests.
STORAGES = {
    **STORAGES,  # noqa: F405
    "staticfiles": {
        "BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage",
    },
}
# Disable the public home response cache so tests see fresh data.
CONTENT_HOME_CACHE_SECONDS = 0
