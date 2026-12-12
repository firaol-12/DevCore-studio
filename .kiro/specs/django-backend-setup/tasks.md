# Implementation Plan: Django Backend Setup

## Overview

The implementation language is Python (Django 5, Django REST Framework), as specified in the design. The plan builds the project bottom-up: scaffold and settings, the User model, token/permission/service logic, then the Auth, Admin, and Public APIs, and finally URL wiring, error handlers, and API docs. Property tests use Hypothesis with `hypothesis.extra.django.TestCase`, at least 100 examples each, tagged `Feature: django-backend-setup, Property N: <text>`. Tests live under `backend/accounts/tests/`.

## Tasks

- [x] 1. Scaffold the Django project and configuration
  - [x] 1.1 Create project skeleton and supporting files
    - Create `backend/` (repository subdirectory) with `manage.py`, the `backend` project package, and the `accounts` app (with `views/`, `urls/`, `tests/` packages)
    - Create `requirements.txt` with Django 5, djangorestframework, djangorestframework-simplejwt, django-environ, django-cors-headers, drf-spectacular, whitenoise, gunicorn, psycopg, plus test dependencies (hypothesis, freezegun)
    - Create `Procfile` with the gunicorn start command, `.env.example` listing every variable read by settings (placeholders only), and a `.gitignore` that excludes `.env`
    - _Requirements: 1.1, 1.2, 1.5, 2.3, 2.5, 13.3_

  - [x] 1.2 Implement `backend/settings.py` and `backend/wsgi.py`
    - Read `SECRET_KEY` and `DATABASE_URL` without defaults (error names the variable), plus `DEBUG`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, email settings, `FRONTEND_BASE_URL`, JWT lifetimes (15 min / 7 days), and `PASSWORD_RESET_TIMEOUT` (default 3600) through django-environ
    - Set `AUTH_USER_MODEL = "accounts.User"`, INSTALLED_APPS, middleware (Security, WhiteNoise, CORS, Session, Common), `REST_FRAMEWORK` (JWT auth, IsAuthenticated default, spectacular schema, `password_reset` throttle at `5/hour`, custom exception handler path), `SIMPLE_JWT`, `SPECTACULAR_SETTINGS`, password validators, `CORS_ALLOW_HEADERS` including `authorization` and `content-type`
    - Configure `STATIC_ROOT` and WhiteNoise `CompressedManifestStaticFilesStorage`; when `DEBUG` is false enable secure cookies, SSL redirect with `SECURE_PROXY_SSL_HEADER`, and HSTS
    - Add a test settings module using the locmem email backend and `MD5PasswordHasher`
    - _Requirements: 1.3, 1.4, 1.5, 2.1, 2.2, 2.4, 2.6, 3.1, 4.6, 6.6, 6.8, 7.7, 10.1, 10.4, 13.1, 13.2, 13.4, 14.7_

  - [x] 1.3 Write smoke and settings tests
    - Assert INSTALLED_APPS and middleware contents, `AUTH_USER_MODEL`, `.env.example` lists each variable read, `.gitignore` contains `.env`, Procfile contains gunicorn, WSGI app imports, security flags when `DEBUG=False`
    - Run settings in a subprocess without `SECRET_KEY` and without `DATABASE_URL` and assert the error names the variable
    - _Requirements: 1.3, 1.4, 1.5, 2.3, 2.4, 2.5, 13.2, 13.3_

- [x] 2. Implement the custom User model
  - [x] 2.1 Create `User`, `Role`, and `UserManager` with initial migration
    - `AbstractBaseUser` + `PermissionsMixin`, email `USERNAME_FIELD` stored lowercase with `UniqueConstraint(Lower("email"))`, `full_name`, `role` (default `member`), `is_active`, `is_staff`, `date_joined`, `REQUIRED_FIELDS = ["full_name"]`, `is_admin` property
    - `create_user` raises a validation error for empty email, normalizes email, hashes password (unusable when `None`); `create_superuser` forces `role=admin`, `is_staff`, `is_superuser`
    - Generate `accounts/migrations/0001_initial.py` and register the model in Django admin
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9_

  - [x] 2.2 Write property test for email normalization
    - **Property 1: Email normalization and case-insensitive identity**
    - **Validates: Requirements 3.2, 4.5**

  - [x] 2.3 Write property test for password hashing
    - **Property 2: Passwords are stored hashed**
    - **Validates: Requirements 3.6**

  - [x] 2.4 Write unit tests for the User model and manager
    - Missing email error, superuser role/flags, default role, unusable password when none given
    - _Requirements: 3.3, 3.7, 3.8_

- [x] 3. Implement tokens, permissions, and services
  - [x] 3.1 Implement `accounts/tokens.py` and `accounts/permissions.py`
    - `account_token_generator`, `build_uid`, `decode_uid`
    - `IsAdmin`, `CanPublish`, `IsOwnerOrAdmin` as specified in the design (active + authenticated + role checks; owner via the User itself or `user`/`owner` attribute)
    - _Requirements: 6.4, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

  - [x] 3.2 Write property test for IsAdmin and CanPublish
    - **Property 8: IsAdmin and CanPublish decision rule**
    - **Validates: Requirements 7.1, 7.2, 7.6**

  - [x] 3.3 Write property test for IsOwnerOrAdmin
    - **Property 9: IsOwnerOrAdmin decision rule**
    - **Validates: Requirements 7.3, 7.4, 7.5**

  - [x] 3.4 Implement `accounts/services.py`
    - `send_set_password_email`, `invite_member` (atomic, `MailerError` on failure), `request_password_reset` (active users only, mail errors logged), `confirm_password_reset` (validate uid/token/password, set password, activate, blacklist tokens), `blacklist_user_tokens`, `deactivate_member` (reject self, atomic, idempotent)
    - _Requirements: 5.6, 6.1, 6.2, 6.3, 6.4, 6.5, 6.7, 8.1, 8.2, 8.4, 8.8, 9.1, 9.2, 9.4, 9.7, 13.4_

- [x] 4. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Implement the Auth API
  - [x] 5.1 Implement auth serializers and throttle
    - In `accounts/serializers.py`: `LoginSerializer` (lowercase email, generic failure message, user payload), `ActiveTokenRefreshSerializer` (rejects missing/inactive users), `LogoutSerializer`, `PasswordResetRequestSerializer`, `PasswordResetConfirmSerializer`
    - In `accounts/throttles.py`: scoped throttle with scope `password_reset`
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.6, 6.2, 6.8_

  - [x] 5.2 Implement auth views and URLs
    - In `accounts/views/auth.py` and `accounts/urls/auth.py`: login, refresh, logout (205, 400 on `TokenError`), password-reset request (throttled, uniform 200), password-reset confirm; use `@extend_schema` on each view
    - _Requirements: 4.1, 5.1, 5.2, 5.3, 5.4, 5.5, 6.1, 6.2, 6.3, 6.4, 6.5, 6.8, 11.3, 12.1_

- [x] 6. Implement the Admin API
  - [x] 6.1 Implement admin serializers
    - In `accounts/serializers.py` add `InviteSerializer` (case-insensitive unique email, `full_name`, role choice default `member`) and `MemberSerializer`
    - _Requirements: 8.1, 8.3, 8.5, 8.6_

  - [x] 6.2 Implement admin views and URLs
    - In `accounts/views/admin.py` and `accounts/urls/admin.py`: `InviteMemberView` (IsAdmin, 201, 502 on `MailerError`) and `DeactivateMemberView` (IsAdmin, non-admin and anonymous get 404 via overridden `permission_denied`, 400 self, 404 unknown id, idempotent 200); use `@extend_schema`
    - _Requirements: 7.8, 8.1, 8.2, 8.3, 8.5, 8.6, 8.7, 8.8, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7, 11.3, 12.2_

- [x] 7. Wire URLs, error handling, public API, and docs
  - [x] 7.1 Implement public view, root URLs, and error handlers
    - `accounts/views/public.py` (`HealthView`, AllowAny, `{"status": "ok"}`) and `accounts/urls/public.py`
    - `backend/exceptions.py` with `api_exception_handler`, JSON `handler404` and `handler500`
    - `backend/urls.py` including `api/auth/`, `api/admin/`, `api/public/`, `api/schema/`, `api/docs/` (Swagger UI)
    - _Requirements: 7.7, 11.1, 11.2, 11.4, 12.1, 12.2, 12.3, 12.4, 12.5, 12.6_

- [x] 8. Write tests for the API layers
  - [x] 8.1 Write property test for login
    - **Property 4: Login succeeds only for active users with correct credentials**
    - **Validates: Requirements 4.1, 4.2, 4.3, 4.4**

  - [x] 8.2 Write property test for revoked refresh tokens
    - **Property 5: Revoked refresh tokens are unusable**
    - **Validates: Requirements 5.2, 5.3, 5.6, 6.7, 9.2**

  - [x] 8.3 Write property test for password reset request
    - **Property 6: Password reset request is uniform and mails only active users**
    - **Validates: Requirements 6.1, 6.2**

  - [x] 8.4 Write property test for reset token use
    - **Property 7: Reset tokens are single-use and set the password**
    - **Validates: Requirements 6.3, 6.4, 6.5, 8.4, 13.4**

  - [x] 8.5 Write unit tests for login, refresh, logout, and password reset
    - Login success, wrong password, unknown email, inactive user; blacklisted refresh rejected, invalid logout token 400, logout without access token 401; reset with valid, invalid, expired (freezegun), and reused token; reset throttle returns 429 after 5 requests
    - _Requirements: 14.1, 14.2, 14.3, 14.7, 14.8_

  - [x] 8.6 Write property test for role validation
    - **Property 3: Role validation**
    - **Validates: Requirements 3.3, 8.3, 8.6**

  - [x] 8.7 Write property test for admin endpoint access matrix
    - **Property 10: Admin endpoint access matrix**
    - **Validates: Requirements 7.8, 8.7, 9.6**

  - [x] 8.8 Write property test for invite
    - **Property 11: Invite creates an inactive user and sends one link**
    - **Validates: Requirements 8.1, 8.2, 8.3**

  - [x] 8.9 Write property test for rejected invites
    - **Property 12: Rejected invites leave no trace**
    - **Validates: Requirements 8.5, 8.6**

  - [x] 8.10 Write property test for deactivation
    - **Property 13: Deactivation is effective and idempotent**
    - **Validates: Requirements 9.1, 9.3, 9.7**

  - [x] 8.11 Write unit tests for permissions, invite, and deactivate
    - Permission classes with admin, member, and anonymous clients including the deactivate 404 exception; invite success with email in outbox, duplicate, invalid role, mail failure (patched `send_mail`), member denied; deactivate success, self, unknown id, token revocation, member and anonymous 404 with `is_active` unchanged
    - _Requirements: 14.4, 14.5, 14.6, 14.7_

  - [x] 8.12 Write property test for CORS allow-list
    - **Property 14: CORS allow-list**
    - **Validates: Requirements 10.1, 10.2, 10.3**

  - [x] 8.13 Write property test for unknown paths
    - **Property 15: Unknown paths return JSON 404**
    - **Validates: Requirements 12.5**

  - [x] 8.14 Write smoke tests for docs, health, static files, and CORS preflight
    - Schema generation with `--fail-on-warn`, `/api/docs/` and `/api/schema/` return 200, health returns 200, `collectstatic` succeeds, preflight allows `Authorization` and `Content-Type`
    - _Requirements: 10.4, 11.1, 11.2, 11.3, 11.4, 12.4, 12.6, 13.1_

- [x] 9. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties
- Unit tests validate specific examples and edge cases
- Run tests with `python manage.py test` (single run, no watch mode)

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2"] },
    { "id": 2, "tasks": ["1.3", "2.1"] },
    { "id": 3, "tasks": ["2.2", "2.3", "2.4", "3.1"] },
    { "id": 4, "tasks": ["3.2", "3.3", "3.4"] },
    { "id": 5, "tasks": ["4"] },
    { "id": 6, "tasks": ["5.1"] },
    { "id": 7, "tasks": ["5.2", "6.1"] },
    { "id": 8, "tasks": ["6.2"] },
    { "id": 9, "tasks": ["7.1"] },
    { "id": 10, "tasks": ["8.1", "8.2", "8.3", "8.4", "8.5", "8.6", "8.7", "8.8", "8.9", "8.10", "8.11", "8.12", "8.13", "8.14"] },
    { "id": 11, "tasks": ["9"] }
  ]
}
```
