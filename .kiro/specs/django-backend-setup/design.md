# Design Document

## Overview

This design covers the foundation of the Django backend for the Company Portfolio & Team Platform. The backend is a Django 5 project named `backend` with one app, `accounts`. It exposes a REST API through Django REST Framework (DRF) under three prefixes: `/api/auth/`, `/api/admin/`, and `/api/public/`.

Key decisions:

| Decision | Choice | Rationale |
|---|---|---|
| Configuration | `django-environ` reading environment variables, optional local `.env` | Satisfies Requirement 2 and works on Render. `env("SECRET_KEY")` without a default raises `ImproperlyConfigured` that names the variable (Req 2.4). |
| User model | `AbstractBaseUser` + `PermissionsMixin`, email as `USERNAME_FIELD`, no username | Req 3.2. Email uniqueness is case-insensitive by normalizing to lowercase on save and by a `UniqueConstraint(Lower("email"))`. |
| Authentication | `djangorestframework-simplejwt` with the token blacklist app | Req 4 and 5. Provides refresh rotation-free blacklist support through `OutstandingToken` and `BlacklistedToken`. |
| Password reset and invite tokens | Django's `PasswordResetTokenGenerator` subclass | Tokens are signed, time-limited (`PASSWORD_RESET_TIMEOUT`), and single-use because the hash includes the password hash and `last_login`. No extra table needed. |
| Rate limiting | DRF `ScopedRateThrottle`, scope `password_reset`, rate `5/hour` | Req 6.8. Keyed by client IP for anonymous requests. |
| API docs | `drf-spectacular` | Req 11. |
| Static files | WhiteNoise `CompressedManifestStaticFilesStorage` | Req 13.1. |
| Error format | Custom DRF exception handler plus JSON 404 handler | Req 12.5 needs JSON 404s outside the layout. |

Research notes that inform the design:

- simplejwt's `TokenObtainPairView` returns 401 for bad credentials and for inactive users, because authentication goes through `authenticate()` and `ModelBackend` rejects inactive users. Its `TokenRefreshView` does not by default check `is_active` of the user, so the design adds a custom refresh serializer that does (Req 5.6, 9.3). See the [simplejwt documentation](https://django-rest-framework-simplejwt.readthedocs.io/en/latest/).
- simplejwt's `JWTAuthentication` rejects tokens of inactive users when `CHECK_USER_IS_ACTIVE` behavior applies (it raises `user_inactive`), which covers Access_Tokens for deactivated users (Req 9.3).
- `BlacklistMixin.blacklist()` on a `RefreshToken` and `OutstandingToken.objects.filter(user=...)` allow bulk revocation (Req 5.2, 6.7, 9.2).
- django-environ's `env.db()` parses `DATABASE_URL`, and `env.list()` parses comma-separated values such as `CORS_ALLOWED_ORIGINS`.
- django-cors-headers omits `Access-Control-Allow-Origin` for origins not in `CORS_ALLOWED_ORIGINS`, and `CORS_ALLOW_HEADERS` can be extended (Req 10).

Content was rephrased from library documentation for compliance with licensing restrictions.

## Architecture

```mermaid
flowchart TD
    Client[Frontend / API client] -->|HTTPS| WN[WhiteNoise + gunicorn]
    WN --> MW[Middleware: Security, CORS, Session, Common]
    MW --> URLS[backend/urls.py]
    URLS -->|/api/auth/| AuthViews[accounts.views auth]
    URLS -->|/api/admin/| AdminViews[accounts.views admin]
    URLS -->|/api/public/| PublicViews[accounts.views public]
    URLS -->|/api/docs/, /api/schema/| Docs[drf-spectacular views]
    AuthViews --> Ser[serializers]
    AdminViews --> Perm[permissions: IsAdmin, IsOwnerOrAdmin, CanPublish]
    AdminViews --> Ser
    Ser --> Svc[services: tokens, mailer, member_service]
    Svc --> Models[(User, Outstanding/Blacklisted tokens)]
    Svc --> Mail[Django email backend]
    Models --> DB[(PostgreSQL)]
```

### Project layout

```
backend/                      # repository subdirectory
  manage.py
  requirements.txt
  Procfile
  .env.example
  backend/
    settings.py
    urls.py
    wsgi.py
    exceptions.py             # exception handler, JSON 404/500 handlers
  accounts/
    models.py                 # User, UserManager
    managers.py               # (optional split of UserManager)
    tokens.py                 # AccountTokenGenerator
    permissions.py            # IsAdmin, IsOwnerOrAdmin, CanPublish
    serializers.py
    services.py               # mailer + member operations
    throttles.py
    views/
      auth.py
      admin.py
      public.py
    urls/
      auth.py
      admin.py
      public.py
    migrations/0001_initial.py
    tests/
```

### Key flows

```mermaid
sequenceDiagram
    participant C as Client
    participant A as Auth_API
    participant S as services
    participant M as Mailer
    Note over C,M: Invite and set password
    C->>A: POST /api/admin/members/invite/ (admin JWT)
    A->>S: invite_member(email, full_name, role)
    S->>S: transaction.atomic: create inactive User
    S->>M: send set-password email (token + uid + frontend URL)
    alt mail fails
        M-->>S: exception
        S-->>A: rollback, raise MailerError
        A-->>C: 502
    else sent
        A-->>C: 201
    end
    C->>A: POST /api/auth/password-reset/confirm/ (uid, token, new_password)
    A->>S: set password, is_active = true, blacklist refresh tokens
    A-->>C: 200
```

### Design decisions

1. **Single confirm endpoint for reset and invite.** Req 8.4 says invite acceptance uses the password-reset confirmation endpoint. Confirmation sets `is_active = True` on success. This also reactivates a deactivated user who completes a reset. To prevent that, the password-reset *request* only sends mail to active users (Req 6.1), so a deactivated user never receives a valid token. Invited users are inactive and get their token from the invite flow only.
2. **Token generator for invites.** A reset request only mails active users, but invite tokens must work for inactive users. `PasswordResetTokenGenerator._make_hash_value` does not use `is_active`, so the same generator works for both.
3. **Single use.** The hash value includes the user's current password hash. After a password change, the old token fails (Req 6.4). For an invited user with an unusable password, the token becomes invalid once a password is set.
4. **Deactivation order.** Deactivation runs in one transaction: set `is_active = False`, then blacklist all outstanding refresh tokens.
5. **404 for non-admin deactivate.** Requirement 7.8 and 9.6 require 404 on `/api/admin/members/{id}/deactivate/` for members and anonymous clients. The view uses authentication classes that do not raise 401 on this endpoint, and its `permission_denied` is overridden to raise `Http404`. All other admin endpoints return 401/403 normally.
6. **Uniform reset response.** The reset request always returns the same 200 body, and mail failures in this flow are logged but not exposed (Req 6.2).
7. **Login error.** Login failures use one generic message, "No active account found with the given credentials", for wrong password, unknown email, and inactive users (Req 4.3, 4.4).

## Components and Interfaces

### Settings (`backend/settings.py`)

| Setting | Source | Notes |
|---|---|---|
| `SECRET_KEY` | `env("SECRET_KEY")` | Required. |
| `DEBUG` | `env.bool("DEBUG", False)` | |
| `ALLOWED_HOSTS` | `env.list("ALLOWED_HOSTS", default=[])` | |
| `DATABASES["default"]` | `env.db("DATABASE_URL")` | Required, PostgreSQL. |
| `CORS_ALLOWED_ORIGINS` | `env.list("CORS_ALLOWED_ORIGINS", default=[])` | `CORS_ALLOW_HEADERS` extends defaults with `authorization`, `content-type`. |
| `EMAIL_*`, `DEFAULT_FROM_EMAIL` | `env` | Backend defaults to SMTP; tests use locmem. |
| `FRONTEND_BASE_URL` | `env("FRONTEND_BASE_URL")` | Used in emailed links. |
| `JWT_ACCESS_LIFETIME_MINUTES` | `env.int(..., 15)` | Feeds `SIMPLE_JWT["ACCESS_TOKEN_LIFETIME"]`. |
| `JWT_REFRESH_LIFETIME_DAYS` | `env.int(..., 7)` | Feeds `SIMPLE_JWT["REFRESH_TOKEN_LIFETIME"]`. |
| `PASSWORD_RESET_TIMEOUT` | `env.int("PASSWORD_RESET_TIMEOUT_SECONDS", 3600)` | Req 6.6. |
| `AUTH_USER_MODEL` | `"accounts.User"` | Set before first migration. |

REST framework configuration:

```python
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": ["rest_framework_simplejwt.authentication.JWTAuthentication"],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_THROTTLE_RATES": {"password_reset": "5/hour"},
    "EXCEPTION_HANDLER": "backend.exceptions.api_exception_handler",
}
```

When `DEBUG` is false: `SESSION_COOKIE_SECURE`, `CSRF_COOKIE_SECURE`, `SECURE_SSL_REDIRECT`, `SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")`, and `SECURE_HSTS_SECONDS` are enabled. `AUTH_PASSWORD_VALIDATORS` uses Django's four default validators.

### Model layer (`accounts/models.py`)

```python
class Role(models.TextChoices):
    ADMIN = "admin"
    MEMBER = "member"

class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra): ...
    def create_superuser(self, email, password=None, **extra): ...  # role=admin
```

- `create_user` raises `ValueError`-derived `ValidationError` when `email` is empty (Req 3.8), lowercases the domain and local part, and calls `set_password` (hashing, Req 3.6; `None` gives an unusable password).
- `create_superuser` forces `role=ADMIN`, `is_staff=True`, `is_superuser=True` (Req 3.7).
- `User.is_admin` property returns `role == ADMIN`.

### Token service (`accounts/tokens.py`)

`account_token_generator = PasswordResetTokenGenerator()`. Helper functions `build_uid(user)` (urlsafe base64 of pk) and `decode_uid(uid)`.

### Services (`accounts/services.py`)

| Function | Behavior |
|---|---|
| `send_set_password_email(user, kind)` | Builds `{FRONTEND_BASE_URL}/reset-password?uid=..&token=..` and sends mail through `django.core.mail.send_mail(fail_silently=False)`. `kind` is `"invite"` or `"reset"` and selects the template text. |
| `invite_member(email, full_name, role)` | In `transaction.atomic()`: create inactive user with unusable password, send email. On any send exception, the transaction rolls back and `MailerError` is raised. |
| `request_password_reset(email)` | Looks up an active user by case-insensitive email, sends mail if found, swallows and logs mail errors. |
| `confirm_password_reset(uid, token, new_password)` | Validates uid and token, runs `validate_password`, sets password, sets `is_active=True`, blacklists all outstanding refresh tokens. |
| `blacklist_user_tokens(user)` | For each `OutstandingToken` of the user, `BlacklistedToken.objects.get_or_create`. |
| `deactivate_member(actor, target)` | Rejects self-deactivation, sets `is_active=False` if active, blacklists tokens, in one transaction. Idempotent for inactive users. |

### Permissions (`accounts/permissions.py`)

```python
class IsAdmin(BasePermission):
    def has_permission(self, request, view):
        u = request.user
        return bool(u and u.is_authenticated and u.is_active and u.role == Role.ADMIN)

class CanPublish(IsAdmin): ...

class IsOwnerOrAdmin(BasePermission):
    def has_object_permission(self, request, view, obj):
        u = request.user
        if not (u and u.is_authenticated and u.is_active): return False
        if u.role == Role.ADMIN: return True
        owner = obj if isinstance(obj, User) else getattr(obj, "user", None) or getattr(obj, "owner", None)
        return owner is not None and owner.pk == u.pk
```

`IsOwnerOrAdmin.has_permission` returns True for authenticated users so that DRF reaches the object check. DRF returns 401 for unauthenticated denials when the authenticator provides `WWW-Authenticate`, which `JWTAuthentication` does, and 403 otherwise.

### API endpoints

| Method and path | View | Permission | Success | Errors |
|---|---|---|---|---|
| POST `/api/auth/login/` | `LoginView` | AllowAny | 200 tokens + user | 401 |
| POST `/api/auth/refresh/` | `RefreshView` | AllowAny | 200 access | 401 |
| POST `/api/auth/logout/` | `LogoutView` | IsAuthenticated | 205 | 400, 401 |
| POST `/api/auth/password-reset/` | `PasswordResetRequestView` | AllowAny, throttled | 200 | 429 |
| POST `/api/auth/password-reset/confirm/` | `PasswordResetConfirmView` | AllowAny | 200 | 400 |
| POST `/api/admin/members/invite/` | `InviteMemberView` | IsAdmin | 201 | 400, 401, 403, 502 |
| POST `/api/admin/members/{id}/deactivate/` | `DeactivateMemberView` | IsAdmin, 404 on denial | 200 | 400, 404 |
| GET `/api/public/health/` | `HealthView` | AllowAny | 200 `{"status": "ok"}` | none |
| GET `/api/schema/`, `/api/docs/` | spectacular views | AllowAny | 200 | none |

Serializers:

- `LoginSerializer` extends `TokenObtainPairSerializer`. It lowercases the email before authentication (Req 4.5), maps all auth failures to one generic `AuthenticationFailed`, and adds `user: {id, email, full_name, role}` to the response. Token lifetimes come from settings.
- `ActiveTokenRefreshSerializer` extends `TokenRefreshSerializer`. After the blacklist check, it loads the user from the token's `user_id` claim and raises `AuthenticationFailed` if the user is missing or inactive.
- `LogoutSerializer` takes `refresh`, and a view calls `RefreshToken(refresh).blacklist()`, converting `TokenError` to 400.
- `PasswordResetRequestSerializer` takes `email`. `PasswordResetConfirmSerializer` takes `uid`, `token`, `new_password`.
- `InviteSerializer` takes `email` (EmailField, case-insensitive uniqueness check), `full_name`, and optional `role` (ChoiceField of `admin`, `member`, default `member`). Field-level errors come from DRF.
- `MemberSerializer` returns `id, email, full_name, role, is_active`.

### URL layout and errors

`backend/urls.py` includes `accounts.urls.auth` at `api/auth/`, `accounts.urls.admin` at `api/admin/`, `accounts.urls.public` at `api/public/`, and the spectacular views. `handler404` and `handler500` return `JsonResponse({"detail": "Not found."}, status=404)` and a similar 500 body, so unknown paths return JSON (Req 12.5). The health view returns only a static status, so no user or unpublished data is exposed (Req 12.6).

OpenAPI: `SPECTACULAR_SETTINGS` defines the JWT bearer scheme through a `JWTAuthentication` extension that spectacular ships (`rest_framework_simplejwt.schema`), and each view uses `@extend_schema` with request and response serializers so the schema generates without warnings (Req 11.3, 11.4).

## Data Models

### User

| Field | Type | Constraints |
|---|---|---|
| `id` | BigAutoField | Primary key |
| `email` | EmailField(255) | Stored lowercase, `UniqueConstraint(Lower("email"))`, login field |
| `full_name` | CharField(150) | Required, may be blank for superusers created via CLI |
| `role` | CharField(10) | Choices `admin` or `member`, default `member` |
| `is_active` | BooleanField | Default True; invited users created with False |
| `is_staff` | BooleanField | Default False, needed by Django admin |
| `date_joined` | DateTimeField | `auto_now_add` |
| `password`, `last_login`, `is_superuser`, `groups`, `user_permissions` | Inherited | From `AbstractBaseUser` and `PermissionsMixin` |

`REQUIRED_FIELDS = ["full_name"]`. `USERNAME_FIELD = "email"`.

### Token tables (from simplejwt)

`OutstandingToken(user, jti, token, created_at, expires_at)` and `BlacklistedToken(token, blacklisted_at)`. No custom token tables are added. Reset and invite tokens are stateless.

### Request and response shapes

```json
// POST /api/auth/login/ 200
{"access": "<jwt>", "refresh": "<jwt>",
 "user": {"id": 1, "email": "a@b.com", "full_name": "A B", "role": "admin"}}

// POST /api/admin/members/invite/ 201
{"id": 2, "email": "new@b.com", "full_name": "New", "role": "member", "is_active": false}

// Validation error 400
{"email": ["A user with this email already exists."]}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

Consolidation notes: login success (4.1, 4.2) and the failure cases (4.3, 4.4) are merged into Property 4. Logout, deactivation, and password change all end with "outstanding refresh tokens are unusable", so criteria 5.2, 5.3, 5.6, 6.7, and 9.2 share Property 5. The permission checks for 7.1, 7.2, and 7.6 collapse into one decision rule (Property 8). The 401/403/404 behavior for non-admin callers of invite and deactivate (7.8, 8.7, 9.6) is one access matrix (Property 10). Invite criteria 8.1 to 8.3 are one property, and the invite rejections 8.5 and 8.6 are another. Criteria 6.3, 6.4, and 8.4 share Property 7.

### Property 1: Email normalization and case-insensitive identity

For any valid email address and any casing variant of it, creating a User with the first form stores a lowercase email, creating a second User with the variant fails, and logging in with the variant authenticates the same User.

**Validates: Requirements 3.2, 4.5**

### Property 2: Passwords are stored hashed

For any password string, a User created with that password has a stored `password` value that differs from the raw password, and `check_password(raw)` returns true.

**Validates: Requirements 3.6**

### Property 3: Role validation

For any string used as a Role, the User model validation and the invite serializer accept it if and only if it is `admin` or `member`; a User created without a Role has the Role `member`.

**Validates: Requirements 3.3, 8.3, 8.6**

### Property 4: Login succeeds only for active users with correct credentials

For any User and any submitted email and password, login returns 200 with an access token, a refresh token, and the User's id, email, full name, and Role if and only if the User is active and the credentials match. Every other attempt returns 401 with a response body identical to every other failed attempt.

**Validates: Requirements 4.1, 4.2, 4.3, 4.4**

### Property 5: Revoked refresh tokens are unusable

For any User with any number of issued refresh tokens, after the User logs out with one token, that token is rejected by the refresh endpoint with 401. After the User is deactivated or completes a password reset, all of the User's outstanding refresh tokens are rejected with 401.

**Validates: Requirements 5.2, 5.3, 5.6, 6.7, 9.2**

### Property 6: Password reset request is uniform and mails only active users

For any email address, the password-reset request returns 200 with the same body. An email is sent if and only if the address belongs to an active User, and a sent email contains a Reset_Token link to the configured frontend URL.

**Validates: Requirements 6.1, 6.2**

### Property 7: Reset tokens are single-use and set the password

For any User and any new password that passes the validators, confirming with a valid Reset_Token sets that password, activates the User, and returns 200. A second confirmation with the same token, a token for another User, or a modified token returns 400 and leaves the password unchanged. A password that fails the validators returns 400 and leaves the password unchanged.

**Validates: Requirements 6.3, 6.4, 6.5, 8.4, 13.4**

### Property 8: IsAdmin and CanPublish decision rule

For any request user (anonymous, or authenticated with any combination of Role and is_active), `IsAdmin` and `CanPublish` grant access if and only if the user is authenticated, active, and has the Role `admin`.

**Validates: Requirements 7.1, 7.2, 7.6**

### Property 9: IsOwnerOrAdmin decision rule

For any request user and any object (a User, or an object with a `user` or `owner` attribute), `IsOwnerOrAdmin` grants object access if and only if the request user is active and either has the Role `admin` or is the owner of the object.

**Validates: Requirements 7.3, 7.4, 7.5**

### Property 10: Admin endpoint access matrix

For any non-admin caller (anonymous or Member_User) and any target, the invite endpoint creates no User and sends no email, and the deactivate endpoint returns 404 and leaves `is_active` unchanged. Anonymous callers get 401 and Member_Users get 403 on the invite endpoint.

**Validates: Requirements 7.8, 8.7, 9.6**

### Property 11: Invite creates an inactive user and sends one link

For any valid email not yet in use, any full name, and any valid Role (or none), an Admin_User's invite returns 201, creates exactly one User with `is_active` false and the requested Role (default `member`), and sends exactly one email to that address containing a link built from the frontend base URL and a Reset_Token.

**Validates: Requirements 8.1, 8.2, 8.3**

### Property 12: Rejected invites leave no trace

For any invite request with a duplicate email (in any casing), an invalid email, or an invalid Role, the response is 400, the number of Users is unchanged, and no email is sent.

**Validates: Requirements 8.5, 8.6**

### Property 13: Deactivation is effective and idempotent

For any other User (active or already inactive), an Admin_User's deactivation request returns 200 and leaves the User inactive. Afterward, login and the User's existing access tokens are rejected, and repeating the request gives the same result.

**Validates: Requirements 9.1, 9.3, 9.7**

### Property 14: CORS allow-list

For any list of allowed origins and any request Origin, the response carries a matching `Access-Control-Allow-Origin` header if and only if the Origin is in the list, and a comma-separated environment value parses to exactly that list.

**Validates: Requirements 10.1, 10.2, 10.3**

### Property 15: Unknown paths return JSON 404

For any request path outside `/api/auth/`, `/api/admin/`, `/api/public/`, `/api/docs/`, and `/api/schema/` (and outside the static prefix), the response status is 404 and the body is valid JSON.

**Validates: Requirements 12.5**

## Error Handling

| Condition | Response |
|---|---|
| Missing `SECRET_KEY` or `DATABASE_URL` at startup | `ImproperlyConfigured` naming the variable; process fails to start |
| Wrong credentials, unknown email, inactive user at login | 401 with one generic message |
| Invalid or blacklisted refresh token | 401 |
| Deactivated user's refresh token | 401 |
| Invalid, expired, or reused reset token | 400, password unchanged |
| Password fails validators | 400 with validator messages |
| Reset requests over 5 per hour per IP | 429 |
| Invite: duplicate email, bad email, bad role | 400 with field errors, no email sent |
| Invite: mail send failure | 502, user creation rolled back |
| Deactivate: self | 400, unchanged |
| Deactivate: unknown id | 404 |
| Deactivate: member or anonymous | 404, unchanged |
| Other admin endpoint denied | 401 unauthenticated, 403 authenticated non-admin |
| Unknown path | JSON 404 |
| Unhandled exception | JSON 500 with no stack trace when DEBUG is false |

Mail failures during password-reset requests are logged and not shown to the caller, so the response stays identical for existing and unknown addresses.

## Testing Strategy

### Approach

Property-based testing applies to the pure and near-pure logic here: permission decisions, email normalization, token generation and validation, settings parsing, and the member state transitions. It does not apply to deployment settings, Swagger UI rendering, WhiteNoise configuration, or the dependency list. Those use example-based and smoke tests.

- **Framework:** Django `TestCase` and DRF `APIClient`, run with `python manage.py test` (single command, non-zero exit on failure, Req 14.8). Property tests use [Hypothesis](https://hypothesis.readthedocs.io/) with `hypothesis.extra.django.TestCase`. Do not implement property testing from scratch.
- **Email:** The test settings use `django.core.mail.backends.locmem.EmailBackend`, so `mail.outbox` is inspected and no real mail is sent (Req 14.7).
- **Property test configuration:** each property is one Hypothesis test with `@settings(max_examples=100)` at minimum and a comment tag `Feature: django-backend-setup, Property N: <text>`. Password hashing uses `MD5PasswordHasher` in test settings to keep 100 iterations fast.

### Unit and integration tests (example-based)

- Login: success, wrong password, unknown email, inactive user (Req 14.1).
- Refresh and logout: blacklisted token rejected, invalid logout token 400, logout without access token 401 (Req 14.2).
- Password reset: valid, invalid, expired (using `freezegun` or patching `PASSWORD_RESET_TIMEOUT`), and reused token (Req 14.3).
- Permission classes with admin, member, and anonymous clients, including the deactivate 404 exception (Req 14.4).
- Invite: success with email in outbox, duplicate, invalid role, mail failure (patched `send_mail` raising), member denied (Req 14.5).
- Deactivate: success, self, unknown id, token revocation, member and anonymous get 404 with `is_active` unchanged (Req 14.6).
- Smoke tests: INSTALLED_APPS and middleware contents, `AUTH_USER_MODEL`, `.env.example` lists each variable read, `.gitignore` contains `.env`, `collectstatic` succeeds, WSGI app importable, Procfile contains gunicorn, security flags when `DEBUG=False`, spectacular schema generation with `--fail-on-warn`, `/api/docs/` returns 200, CORS preflight allows `Authorization` and `Content-Type`, unknown path returns JSON 404, health endpoint returns 200.
- Settings tests that run `environ` loading in a subprocess without `SECRET_KEY` and without `DATABASE_URL` and assert the error names the variable.

### Property tests

One Hypothesis test per property listed in the Correctness Properties section, each configured for at least 100 examples and tagged with its property number.
