"""Django settings for the Company Portfolio & Team Platform backend.

All configuration is read from environment variables through django-environ.
A local ``.env`` file next to ``manage.py`` is loaded when present.
"""
from datetime import timedelta
from pathlib import Path

import environ
from django.core.exceptions import ImproperlyConfigured
from corsheaders.defaults import default_headers

BASE_DIR = Path(__file__).resolve().parent.parent

env = environ.Env()
_env_file = BASE_DIR / ".env"
if _env_file.exists():
    environ.Env.read_env(str(_env_file))

# Core -----------------------------------------------------------------------
# No defaults: a missing value raises ImproperlyConfigured naming the variable.
SECRET_KEY = env("SECRET_KEY")
DATABASES = {"default": env.db("DATABASE_URL")}

DEBUG = env.bool("DEBUG", default=False)

# Hosts and origins ----------------------------------------------------------
# Values are normalized so common mistakes in the dashboard ("https://host/",
# spaces after commas, quotes) don't turn into a silent "Bad Request (400)".
ON_VERCEL = bool(env("VERCEL", default=""))


def _bare_host(value: str) -> str:
    """'https://Example.com/path ' -> 'example.com' (ALLOWED_HOSTS form)."""
    value = value.strip().strip("\"'").strip()
    if "://" in value:
        value = value.split("://", 1)[1]
    return value.split("/", 1)[0].strip().lower()


def _origin(value: str) -> str:
    """'example.com/' or 'https://example.com/x' -> 'https://example.com' (CORS/CSRF form)."""
    value = value.strip().strip("\"'").strip().rstrip("/")
    if not value:
        return ""
    if "://" not in value:
        value = f"https://{value}"
    scheme, rest = value.split("://", 1)
    return f"{scheme.lower()}://{rest.split('/', 1)[0].lower()}"


def _unique(items):
    return list(dict.fromkeys(i for i in items if i))


FRONTEND_BASE_URL = env("FRONTEND_BASE_URL").strip().rstrip("/")

ALLOWED_HOSTS = _unique(_bare_host(h) for h in env.list("ALLOWED_HOSTS", default=[]))
if ON_VERCEL:
    # Vercel system variables: the deployment, branch and production hostnames
    # (no scheme). ".vercel.app" also covers preview deployments.
    ALLOWED_HOSTS = _unique([
        *ALLOWED_HOSTS,
        *(_bare_host(env(name, default="")) for name in (
            "VERCEL_URL", "VERCEL_BRANCH_URL", "VERCEL_PROJECT_PRODUCTION_URL",
        )),
        ".vercel.app",
    ])
if "*" in ALLOWED_HOSTS and not DEBUG:
    raise ImproperlyConfigured("ALLOWED_HOSTS must list real hostnames in production, not '*'.")

# Applications ---------------------------------------------------------------
INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "rest_framework_simplejwt.token_blacklist",
    "corsheaders",
    "drf_spectacular",
    "accounts",
    "profiles",
    "projects",
    "content",
    "chatbot",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "backend.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "backend.wsgi.application"

# Authentication -------------------------------------------------------------
AUTH_USER_MODEL = "accounts.User"

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

PASSWORD_RESET_TIMEOUT = env.int("PASSWORD_RESET_TIMEOUT_SECONDS", default=3600)

# Django REST framework ------------------------------------------------------
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_THROTTLE_RATES": {
        "password_reset": "5/hour",
        "contact": "5/hour",
        "contact_burst": "2/minute",
        "chat": env("CHAT_RATE", default="60/hour"),
        "chat_burst": env("CHAT_BURST_RATE", default="6/minute"),
    },
    "EXCEPTION_HANDLER": "backend.exceptions.api_exception_handler",
}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(
        minutes=env.int("JWT_ACCESS_LIFETIME_MINUTES", default=15)
    ),
    "REFRESH_TOKEN_LIFETIME": timedelta(
        days=env.int("JWT_REFRESH_LIFETIME_DAYS", default=7)
    ),
    "ROTATE_REFRESH_TOKENS": False,
    "BLACKLIST_AFTER_ROTATION": False,
    "AUTH_HEADER_TYPES": ("Bearer",),
}

SPECTACULAR_SETTINGS = {
    "TITLE": "Company Portfolio & Team Platform API",
    "DESCRIPTION": "REST API for authentication, member management, and public content.",
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "COMPONENT_SPLIT_REQUEST": True,
    "ENUM_NAME_OVERRIDES": {
        "ContentSocialPlatformEnum": [(p, p) for p in ["github", "linkedin", "twitter", "facebook", "instagram", "youtube", "other"]],
        "ProfileSocialPlatformEnum": "profiles.models.SocialLink.Platform",
    },
}

# CORS -----------------------------------------------------------------------
# The frontend origin (FRONTEND_BASE_URL) is always allowed; list extra origins
# such as preview URLs in CORS_ALLOWED_ORIGINS. Origins need a scheme and no path.
CORS_ALLOWED_ORIGINS = _unique([
    _origin(FRONTEND_BASE_URL),
    *(_origin(o) for o in env.list("CORS_ALLOWED_ORIGINS", default=[])),
])
CORS_ALLOW_HEADERS = (*default_headers, "authorization", "content-type")
# Only needed for cookie/session POSTs (e.g. the Django admin); the API uses JWT.
CSRF_TRUSTED_ORIGINS = _unique([
    *CORS_ALLOWED_ORIGINS,
    *(_origin(o) for o in env.list("CSRF_TRUSTED_ORIGINS", default=[])),
    *(f"https://{h}" for h in ALLOWED_HOSTS if not h.startswith(".")),
])

# Email ----------------------------------------------------------------------
EMAIL_BACKEND = env(
    "EMAIL_BACKEND", default="django.core.mail.backends.smtp.EmailBackend"
)
EMAIL_HOST = env("EMAIL_HOST", default="localhost")
EMAIL_PORT = env.int("EMAIL_PORT", default=587)
EMAIL_HOST_USER = env("EMAIL_HOST_USER", default="")
EMAIL_HOST_PASSWORD = env("EMAIL_HOST_PASSWORD", default="")
EMAIL_USE_TLS = env.bool("EMAIL_USE_TLS", default=True)
DEFAULT_FROM_EMAIL = env("DEFAULT_FROM_EMAIL", default="noreply@example.com")

# Content ----------------------------------------------------------------------
CONTACT_NOTIFICATION_EMAILS = env.list("CONTACT_NOTIFICATION_EMAILS", default=[])
CONTENT_HOME_CACHE_SECONDS = env.int("CONTENT_HOME_CACHE_SECONDS", default=30)
LOGO_MAX_BYTES = env.int("LOGO_MAX_BYTES", default=2 * 1024 * 1024)

# RAG chatbot ------------------------------------------------------------------
# Answer model: OpenRouter, free models only (ids ending in ":free", or the
# "openrouter/free" router). The chat endpoint returns 503 until a key is set.
OPENROUTER_API_KEY = env("OPENROUTER_API_KEY", default="")
OPENROUTER_BASE_URL = env("OPENROUTER_BASE_URL", default="https://openrouter.ai/api/v1")
OPENROUTER_MODEL = env("OPENROUTER_MODEL", default="google/gemma-4-31b-it:free")
# Tried in order when the main model is rate-limited or down.
OPENROUTER_FALLBACK_MODELS = env.list(
    "OPENROUTER_FALLBACK_MODELS",
    default=["nvidia/nemotron-3.5-lightning:free", "openrouter/free"],
)
OPENROUTER_TIMEOUT_SECONDS = env.int("OPENROUTER_TIMEOUT_SECONDS", default=45)

for _model_id in [OPENROUTER_MODEL, *OPENROUTER_FALLBACK_MODELS]:
    if not (_model_id.endswith(":free") or _model_id == "openrouter/free"):
        raise ImproperlyConfigured(
            f"OpenRouter model {_model_id!r} is not a free model. Use an id ending in "
            "':free' or 'openrouter/free'."
        )

# Embeddings run locally with fastembed (ONNX, CPU), so they cost nothing.
# The vector column is fixed at 384 dimensions; another model needs a migration.
RAG_EMBEDDING_MODEL = env("RAG_EMBEDDING_MODEL", default="BAAI/bge-small-en-v1.5")
# Vercel's filesystem is read-only except /tmp.
RAG_EMBEDDING_CACHE_DIR = env(
    "RAG_EMBEDDING_CACHE_DIR",
    default="/tmp/fastembed" if ON_VERCEL else str(BASE_DIR / ".cache" / "fastembed"),
)
RAG_CHUNK_SIZE = env.int("RAG_CHUNK_SIZE", default=1000)
RAG_CHUNK_OVERLAP = env.int("RAG_CHUNK_OVERLAP", default=150)
RAG_TOP_K = env.int("RAG_TOP_K", default=6)
# Website content is re-indexed on chat requests at most this often (changed parts only).
RAG_SITE_SYNC_SECONDS = env.int("RAG_SITE_SYNC_SECONDS", default=60)
RAG_UPLOAD_MAX_BYTES = env.int("RAG_UPLOAD_MAX_BYTES", default=10 * 1024 * 1024)
RAG_PDF_MAX_PAGES = env.int("RAG_PDF_MAX_PAGES", default=300)

# Internationalization -------------------------------------------------------
LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

# Static files ---------------------------------------------------------------
STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

# Media (uploaded files) -------------------------------------------------------
# MEDIA_STORAGE selects where uploads go: "filesystem" (default, local dev),
# "s3" (django-storages) or "cloudinary" (django-cloudinary-storage).
MEDIA_URL = env("MEDIA_URL", default="/media/")
MEDIA_ROOT = BASE_DIR / "media"
MEDIA_STORAGE = env("MEDIA_STORAGE", default="filesystem").lower()
PROFILE_PHOTO_MAX_BYTES = env.int("PROFILE_PHOTO_MAX_BYTES", default=5 * 1024 * 1024)

if MEDIA_STORAGE == "filesystem":
    _default_storage = {"BACKEND": "django.core.files.storage.FileSystemStorage"}
elif MEDIA_STORAGE == "s3":
    _default_storage = {
        "BACKEND": "storages.backends.s3.S3Storage",
        "OPTIONS": {
            "bucket_name": env("AWS_STORAGE_BUCKET_NAME"),
            "region_name": env("AWS_S3_REGION_NAME", default=None),
            "access_key": env("AWS_ACCESS_KEY_ID", default=None),
            "secret_key": env("AWS_SECRET_ACCESS_KEY", default=None),
            "endpoint_url": env("AWS_S3_ENDPOINT_URL", default=None),
            "custom_domain": env("AWS_S3_CUSTOM_DOMAIN", default=None),
            "querystring_auth": False,
            "default_acl": None,
            "file_overwrite": False,
        },
    }
elif MEDIA_STORAGE == "cloudinary":
    INSTALLED_APPS += ["cloudinary_storage", "cloudinary"]
    CLOUDINARY_STORAGE = {
        "CLOUD_NAME": env("CLOUDINARY_CLOUD_NAME"),
        "API_KEY": env("CLOUDINARY_API_KEY"),
        "API_SECRET": env("CLOUDINARY_API_SECRET"),
    }
    _default_storage = {"BACKEND": "cloudinary_storage.storage.MediaCloudinaryStorage"}
else:
    raise ImproperlyConfigured(
        "MEDIA_STORAGE must be one of: filesystem, s3, cloudinary"
    )

STORAGES = {
    "default": _default_storage,
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage",
    },
}

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# Production security --------------------------------------------------------
if not DEBUG:
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_SSL_REDIRECT = True
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SECURE_HSTS_SECONDS = 31536000
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_HSTS_PRELOAD = True
