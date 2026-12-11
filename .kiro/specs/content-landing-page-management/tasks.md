# Implementation Plan: Content Landing Page Management

## Overview

Implement the new Django app `backend/content/` in Python (Django 5, DRF, drf-spectacular), following the existing `accounts`, `profiles` and `projects` conventions. The order is: scaffolding and settings, models, validators and schemas, services (draft, publish, lifecycle, logo), admin API, public and aggregate endpoints, contact form, then final schema and integration checks. Property tests use `hypothesis` with `max_examples` of at least 25 and `deadline=None`, in `content/tests/test_property_*.py`. Run tests with `python manage.py test --settings=backend.test_settings`.

## Tasks

- [x] 1. Scaffold the content app and wire platform settings
  - Create `backend/content/` with `__init__.py`, `apps.py`, empty `views/`, `urls/`, `tests/` packages and `management/commands/` packages
  - Add `"content"` to `INSTALLED_APPS`, add `"contact": "5/hour"` and `"contact_burst": "2/minute"` to `DEFAULT_THROTTLE_RATES`, add `CONTACT_NOTIFICATION_EMAILS`, `CONTENT_HOME_CACHE_SECONDS` (default 30) and `LOGO_MAX_BYTES` (default 2 MB) env settings in `backend/settings.py`
  - Set `CONTENT_HOME_CACHE_SECONDS = 0` in `backend/test_settings.py`
  - Document the new variables in `backend/.env.example`
  - Extract `public_team_profiles()` in `profiles/views/public.py` (same behavior) so `content` can import it
  - _Requirements: 16.1, 16.2, 10.8, 13.5_

- [x] 2. Implement content models and initial migration
  - [x] 2.1 Create models and migration
    - In `content/models.py` add abstract `PublishableContent` (draft_data, published_data, revision, updated_at/by, published_at/by, `State`, `state`, `snapshot()`) and abstract `SingletonContent` (`singleton_key` unique plus CHECK constraint, `load(for_update=False)` with `IntegrityError` retry, `delete()` raising `ProtectedError`)
    - Add `SiteSettings` (draft_logo, published_logo, `content_logo_path`, snapshot including logo names), `HeroSection`, `AboutSection`, `TeamSectionIntro`, `Service` (index on `published_at`) and `ContactMessage` (indexes on `created_at` and `notification_status`)
    - Generate and commit `content/migrations/0001_initial.py`; use `check=` or `condition=` according to the installed Django version
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.4, 2.5, 2.6, 2.7, 2.8, 12.8, 16.3_

  - [x] 2.2 Write property test for computed state
    - **Property 16: Computed state**
    - **Validates: Requirements 2.5, 2.6, 2.7**

  - [x] 2.3 Write unit tests for models
    - Test `load()` creates once and returns the same row, second `create()` raises `IntegrityError`, `delete()` raises, `snapshot()` includes logo names
    - **Property 7: Singleton**
    - **Validates: Requirements 1.3, 1.4, 1.5, 1.6, 2.8**

- [x] 3. Implement validators and section schemas
  - [x] 3.1 Create `content/validators.py`
    - `PlainTextField` (trim, strip tags, reject NUL and control characters, optional newlines), `CtaUrlField`, `validate_http_url`, `TechnologyNames` (trim, case-insensitive de-dup, max 20 names, 50 characters each)
    - `validate_logo` that reuses the `profiles/validators.py` image check, limited by `LOGO_MAX_BYTES`, JPEG/PNG/WebP only, no SVG
    - _Requirements: 3.7, 3.8, 3.9, 3.10, 3.16, 7.2, 7.3, 7.4_

  - [x] 3.2 Create `content/schemas.py`
    - `StrictSerializer` that rejects unknown keys, plus `SiteSettingsData`, `HeroData`, `AboutData`, `ServiceData`, `TeamSectionData` and their nested item serializers with the bounds from the design
    - `REQUIRED_TO_PUBLISH`, `MAX_SERVICES = 50`, `MAX_DRAFT_BYTES = 20_000`, `validate_shape()` and `validate_publishable()`
    - Bind each model to its data serializer (`model.data_serializer`)
    - _Requirements: 3.4, 3.5, 3.6, 3.11, 3.12, 2.3, 16.11_

  - [x] 3.3 Write unit tests for schemas and validators
    - Cover unknown keys, bounds, URL schemes, relative CTA URLs, tag stripping, control characters, draft size cap, blank values allowed in shape validation, completeness failures, technology de-duplication
    - _Requirements: 3.5, 3.6, 3.7, 3.8, 3.9, 3.10, 3.11, 3.12, 3.16_

- [x] 4. Implement serializers, selectors and the draft and publish services
  - [x] 4.1 Create `content/serializers.py` (admin and public)
    - Admin envelope serializers per section and for `Service` (draft, published, state, revision, updated_at/by, published_at/by, `logo_url` for site settings)
    - Public allow-list serializers for each section and for a service, built on the schema serializers
    - _Requirements: 3.1, 9.4, 9.8, 16.4, 16.11_

  - [x] 4.2 Create `content/selectors.py`
    - `published_sections()`, `draft_sections()`, `featured_projects()` (via `projects.views.public.public_projects`, max 6, featured, not archived), `team_preview()` (via `public_team_profiles()`, max 6, display order)
    - _Requirements: 9.5, 9.6, 9.7_

  - [x] 4.3 Implement draft update, publish and cache helpers in `content/services.py`
    - `update_draft()` (row lock, `expected_revision` check, PATCH merge, strict validation, size cap, revision +1, `updated_by`) and `RevisionConflict`
    - `publish_section()` (atomic, lock, revision check, `validate_publishable`, deep copy, logo name copy, old logo cleanup after commit, `on_commit(invalidate_home_cache)`)
    - `invalidate_home_cache()` that logs and swallows cache backend errors
    - _Requirements: 3.2, 3.3, 3.4, 3.13, 3.15, 4.1, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 5.10, 10.4, 10.6_

  - [x] 4.4 Write property test for revision behavior
    - **Property 12: Revision**
    - **Validates: Requirements 3.2, 3.13, 5.4**

  - [x] 4.5 Write property test for publish copying the draft
    - **Property 2: Publish copies the draft**
    - **Validates: Requirements 5.1, 5.8**

  - [x] 4.6 Write unit tests for publish atomicity
    - Failed completeness, stale revision and a patched `save` error leave the database unchanged and do not invalidate the cache
    - **Property 3: Publish is atomic**
    - **Validates: Requirements 5.3, 5.4, 5.6**

- [x] 5. Implement service lifecycle and logo operations
  - [x] 5.1 Add lifecycle functions to `content/services.py`
    - `unpublish_service()`, `reorder_services()`, `publish_all_services()` (validate all first, then write, all-or-nothing), `PublishBlocked`, cache invalidation on commit, and the 50-service creation cap helper
    - _Requirements: 2.3, 6.2, 6.3, 6.5, 6.6, 6.7, 6.8, 6.9, 6.10, 6.11, 10.4_

  - [x] 5.2 Add logo functions to `content/services.py`
    - `set_draft_logo()` (random file name, revision +1, delete old draft file after commit unless live, delete stored file when the DB save fails) and `clear_draft_logo()`
    - _Requirements: 7.1, 7.5, 7.6, 7.7, 7.8, 4.1_

  - [x] 5.3 Write property test for service ordering
    - **Property 10: Ordering**
    - **Validates: Requirements 6.10, 6.11**

  - [x] 5.4 Write property test for unpublish
    - **Property 9: Unpublish**
    - **Validates: Requirements 6.2, 6.3**

  - [x] 5.5 Write unit tests for logo handling and publish-all atomicity
    - Draft versus live logo isolation, publish copies the reference, clearing the draft logo then publishing removes the live logo, publish-all with one invalid service writes nothing, reorder validation errors
    - _Requirements: 5.2, 5.9, 5.10, 6.6, 6.9, 7.1, 7.5, 7.6, 7.7, 7.8_

- [x] 6. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 7. Implement the admin content API
  - [x] 7.1 Create section views in `content/views/admin.py`
    - `SingletonSectionView` base (GET, PUT, PATCH, `IsAuthenticated`, `expected_revision` handling) with `SiteSettingsView`, `HeroSectionView`, `AboutSectionView`, `TeamSectionView`
    - `SingletonPublishView` subclasses (`CanPublish`, optional `revision` body, 400 and 409 mapping), and the logo upload and delete view (multipart `logo`)
    - Explicit serializers and `extend_schema` on every view; map `RevisionConflict` to 409
    - _Requirements: 3.1, 3.2, 3.13, 3.14, 5.1, 5.3, 5.4, 7.1, 7.5, 15.1, 15.4, 15.5, 15.6, 16.4_

  - [x] 7.2 Add `ServiceViewSet` to `content/views/admin.py`
    - List, create, retrieve, PUT, PATCH (`IsAuthenticated`), DELETE, `publish`, `unpublish`, `publish-all` (`CanPublish`), `reorder` (`IsAuthenticated`)
    - `lookup_value_regex = r"\d+"`, detail-less actions registered first, 50-service cap returns 400, cache invalidation on delete
    - _Requirements: 2.3, 6.1, 6.2, 6.4, 6.5, 6.8, 6.9, 6.12, 15.2, 15.4, 15.5, 15.6, 15.7_

  - [x] 7.3 Create `content/urls/admin.py` and mount it
    - Register section routes and the service router; mount under `api/admin/` in `backend/urls.py`
    - _Requirements: 16.1, 15.1, 15.3_

  - [x] 7.4 Write property test for draft isolation
    - **Property 1: Draft isolation**
    - **Validates: Requirements 4.1, 4.2**

  - [x] 7.5 Write property test for authorization
    - **Property 6: Authorization**
    - **Validates: Requirements 15.1, 15.2, 15.3, 15.4**

  - [x] 7.6 Write property test for schema rejection through the API
    - **Property 8: Schema**
    - **Validates: Requirements 3.5, 3.6, 3.7, 3.9, 3.10, 3.11**

  - [x] 7.7 Write unit tests for the admin API
    - Draft and publish separation for each section and for services (sentinel values), member versus publisher versus anonymous, 404 and inactive user cases, service CRUD, reorder, publish-all, logo upload errors
    - _Requirements: 3.1, 4.1, 4.2, 4.4, 4.5, 6.1, 6.4, 6.12, 7.2, 7.3, 7.4, 15.1, 15.2, 15.3, 15.6, 15.7, 16.5, 16.7_

- [x] 8. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 9. Implement the public home, preview and overview endpoints
  - [x] 9.1 Add payload builders to `content/services.py`
    - `build_home_payload()` (cache of published sections only, absolute logo URL per request, live projects and team, `HOME_CACHE_KEY`) and `build_preview_payload()` (drafts, all services in draft order, `meta` with `publishable`, no cache use)
    - _Requirements: 4.3, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.8, 9.1, 9.2, 9.3, 9.8, 9.10, 9.11, 10.1, 10.2, 10.3, 10.6, 10.7_

  - [x] 9.2 Create the public home view and URLs
    - `PublicHomeView` in `content/views/public.py` (`authentication_classes = []`, `AllowAny`), `content/urls/public.py`, mount under `api/public/` in `backend/urls.py`
    - _Requirements: 9.1, 9.9, 16.1, 16.4_

  - [x] 9.3 Add preview and overview endpoints
    - Add `build_overview()` to `content/services.py` (aggregate counts per the design, content counts over singleton rows or implied `unpublished`, no account fields)
    - Add `PreviewView` (authenticated, `Cache-Control: no-store`) and `OverviewView` to `content/views/admin.py` and register them in `content/urls/admin.py`; add overview serializers to `content/serializers.py`
    - _Requirements: 8.1, 8.7, 8.9, 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 11.8, 11.9, 11.10, 16.4_

  - [x] 9.4 Write property test for draft leakage
    - **Property 4: No draft leakage**
    - **Validates: Requirements 4.3, 4.4, 4.5, 8.9, 10.3**

  - [x] 9.5 Write property test for the public allow-list
    - **Property 5: Public allow-list**
    - **Validates: Requirements 9.4**

  - [x] 9.6 Write property test for preview mirroring the draft
    - **Property 11: Preview mirrors draft**
    - **Validates: Requirements 8.1, 8.2, 8.3, 8.4, 8.5**

  - [x] 9.7 Write property test for overview consistency
    - **Property 15: Overview consistency**
    - **Validates: Requirements 11.3, 11.5, 11.9**

  - [x] 9.8 Write unit tests for home, preview, overview and cache
    - Null sections and empty lists, featured projects and team preview filters, logo URL, query ceilings, cache hit and invalidation with `override_settings(CONTENT_HOME_CACHE_SECONDS=60)`, cache backend errors, preview headers and 401, overview recent lists and 401
    - _Requirements: 8.7, 8.8, 8.9, 9.2, 9.3, 9.5, 9.6, 9.9, 9.10, 9.11, 10.1, 10.2, 10.4, 10.5, 10.6, 10.7, 11.6, 11.8, 11.10_

- [x] 10. Implement the contact form
  - [x] 10.1 Create throttles and the contact serializer
    - `content/throttles.py` with `ContactBurstThrottle` and `ContactThrottle` (per-IP, `get_ident`)
    - `ContactSerializer` in `content/serializers.py` (length bounds, control character rejection, letters-or-digits rule, published-service check with one error message, honeypot `website`)
    - _Requirements: 12.2, 12.3, 12.4, 12.5, 12.6, 12.7, 13.5, 13.6_

  - [x] 10.2 Add contact functions to `content/services.py`
    - `submit_contact()` (honeypot returns without storing, saves IP and truncated user agent) and `send_contact_notification()` (plain-text single-line subject, `Reply-To`, status `sent`, `failed` with truncated error, or `skipped`, recipient fallback to the published contact email, never raises)
    - _Requirements: 12.1, 12.8, 13.1, 14.1, 14.2, 14.3, 14.5, 14.6, 14.7, 14.8_

  - [x] 10.3 Add `ContactView` and its route
    - `POST /api/public/contact/` in `content/views/public.py` (`authentication_classes = []`, both throttles evaluated before validation, fixed 201 body for success and honeypot, no stored data or error detail in responses) and register it in `content/urls/public.py`
    - _Requirements: 12.1, 12.9, 12.10, 13.2, 13.3, 13.4, 13.7, 14.4, 16.4_

  - [x] 10.4 Create the `send_pending_contact_notifications` management command
    - Retry `pending` and `failed` rows oldest first with a `--limit` option and update each status
    - _Requirements: 14.9_

  - [x] 10.5 Create `content/admin.py`
    - Register the content models and `ContactMessage` with `ip_address` read-only and no add permission
    - _Requirements: 12.11, 12.12_

  - [x] 10.6 Write property test for contact storage and validation
    - **Property 13: Contact storage**
    - **Validates: Requirements 12.1, 12.2, 12.3, 12.4, 12.5, 13.1, 13.2**

  - [x] 10.7 Write property test for contact email failure
    - **Property 14: Contact email failure**
    - **Validates: Requirements 14.1, 14.3, 14.4**

  - [x] 10.8 Write unit tests for contact and the command
    - Valid submission and `mail.outbox`, header injection rejected, honeypot, throttles (third request in a minute, sixth in an hour, `Retry-After`), unpublished service rejected, skipped status, response contains no private data, command retries failed rows
    - _Requirements: 12.1, 12.3, 12.7, 12.9, 13.1, 13.3, 13.4, 14.2, 14.5, 14.6, 14.9, 16.8_

- [x] 11. Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 12. Final schema checks and integration
  - [x] 12.1 Add schema generation and migration checks
    - Test that `spectacular --fail-on-warn` passes with the new views and that `makemigrations --check --dry-run` reports no changes; fix any missing `extend_schema` metadata found
    - Clear the cache in `setUp` of every content test class
    - _Requirements: 16.3, 16.4, 16.10_

  - [x] 12.2 Write an end-to-end integration test
    - Member edits all sections, publisher previews and publishes, visitor reads home, visitor submits contact, publisher reads overview
    - _Requirements: 4.2, 5.1, 8.1, 9.1, 11.1, 12.1, 16.5_

- [x] 13. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate the universal correctness properties from the design (Properties 1 to 16, one sub-task each)
- Unit tests validate specific examples and edge cases

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["2.2", "2.3", "3.1"] },
    { "id": 3, "tasks": ["3.2"] },
    { "id": 4, "tasks": ["3.3", "4.1", "4.2"] },
    { "id": 5, "tasks": ["4.3"] },
    { "id": 6, "tasks": ["4.4", "4.5", "4.6", "5.1"] },
    { "id": 7, "tasks": ["5.2"] },
    { "id": 8, "tasks": ["5.3", "5.4", "5.5"] },
    { "id": 9, "tasks": ["6"] },
    { "id": 10, "tasks": ["7.1"] },
    { "id": 11, "tasks": ["7.2"] },
    { "id": 12, "tasks": ["7.3"] },
    { "id": 13, "tasks": ["7.4", "7.5", "7.6", "7.7"] },
    { "id": 14, "tasks": ["8"] },
    { "id": 15, "tasks": ["9.1"] },
    { "id": 16, "tasks": ["9.2", "9.3"] },
    { "id": 17, "tasks": ["9.4", "9.5", "9.6", "9.7", "9.8", "10.1", "10.2"] },
    { "id": 18, "tasks": ["10.3", "10.4", "10.5"] },
    { "id": 19, "tasks": ["10.6", "10.7", "10.8"] },
    { "id": 20, "tasks": ["11"] },
    { "id": 21, "tasks": ["12.1", "12.2"] },
    { "id": 22, "tasks": ["13"] }
  ]
}
```
