# Design Document: Content Landing Page Management

## Overview

The `content` app adds a draft/publish content layer for the public landing page. Admin-side editors maintain site settings, hero, about, services and the team-section intro. Visitors see only the published copy. Members edit drafts, admins (`CanPublish`) publish them, and a preview endpoint shows the draft landing page to any authenticated user.

The app also provides three aggregate endpoints. `GET /api/public/home/` returns every published section plus featured projects and a team preview in one response. `GET /api/admin/overview/` returns dashboard counts and recently updated records. `POST /api/public/contact/` accepts visitor inquiries, stores them in `ContactMessage`, and emails the team.

The design follows the existing codebase. It uses Django 5, DRF and drf-spectacular. It keeps the `urls/` and `views/` packages, explicit serializers, and public allow-list serializers. It reuses `accounts.permissions.CanPublish`, the image validator from `profiles/validators.py`, the env-driven media storage, and the scoped-throttle rate settings. All code below is Python (Django and DRF were named in the request).

Scope note: the SRS v1.2 puts Hero, About and Services in frontend config for v1.0 and defers CMS editors to v1.1+. This spec implements that deferred CMS. A section that has never been published is returned as `null` (or an empty list for services), so the frontend can keep falling back to `src/config/site.ts`.

### Design Decisions (resolved)

| # | Question | Decision | Rationale |
|---|----------|----------|-----------|
| D1 | JSON vs status pattern | Each content row stores `draft_data` and `published_data` (JSON), plus metadata columns. | Sections are small documents edited and published as a unit. Publishing is one atomic row update (`published_data = deepcopy(draft_data)`). A status pattern would need a second row per section, or a status on every field. That makes "edit draft while live copy stays untouched" a row-cloning problem and complicates the singleton rule. The cost is no SQL-level queries on JSON fields. Content is read whole, so this does not matter. |
| D2 | Schema validation on write | One DRF `Serializer` per section is the JSON schema. Shape is validated on every draft write. Completeness is validated again on publish. Unknown keys are rejected. | Stored JSON can only contain allow-listed keys with bounded sizes and types. A bad write fails with 400 at the edit, not at publish time. The same classes act as the public allow-list. |
| D3 | Singletons | `singleton_key` column (always 1) with a `UNIQUE` constraint and a `CHECK (singleton_key = 1)`. `Model.load()` does `get_or_create` with an `IntegrityError` retry. No create or delete endpoint. `delete()` raises. | Enforced by the database, so it holds under concurrent first requests and for code that bypasses the API. |
| D4 | Services | One row per service. Order lives inside the JSON (`order`). Each service is published, unpublished and deleted independently. Reordering is a draft operation, and a bulk `publish-all` publishes order changes atomically. | Matches "per-service publishing". Sorting in Python by `(order, id)` is fine because the service count is capped at 50. |
| D5 | Logo upload | Two `ImageField`s, `draft_logo` and `published_logo`, on `SiteSettings`. Uploaded through a separate multipart endpoint. Publish copies the stored file name, not the bytes. | Files cannot live in JSON, and a draft logo must not replace the live one. Copying the name makes publish atomic and cheap. Replacement deletes a file only when neither slot still references it. |
| D6 | Preview | `GET /api/admin/content/preview/` (any authenticated active user). Same shape as the home response, built from drafts, plus a `meta` block. `Cache-Control: no-store`. | The frontend can render the landing page from either endpoint with the same components. |
| D7 | Publish atomicity | `transaction.atomic()` plus `select_for_update()`, then revalidate and copy. `publish-all` locks all service rows in one transaction and is all-or-nothing. An optional `revision` in the request body gives a 409 if the draft changed after the admin reviewed it. | Prevents publishing a half-written or stale draft, and prevents partial reorders. |
| D8 | Home aggregate and caching | Sections are cached as one published payload (`content:home:sections`). Projects and team are always queried live. Cache is cleared on every publish, unpublish and delete. A short TTL bounds staleness on multi-worker setups. | Section data only changes on publish, so invalidation is exact. Projects and team change through other apps, so they are not cached. This avoids cross-app signals. |
| D9 | Contact | `ContactMessage` row is saved first. A honeypot field silently discards bots. Two IP throttles apply (`contact_burst`, `contact`). The email is sent after the row is saved. A mail failure marks the row `failed` and still returns 201. | Never lose a visitor's message because SMTP is down. Bots get no signal that they were detected. |

## Architecture

```mermaid
graph TD
    subgraph Clients
        V[Visitor / Next.js public site]
        M[Member / admin dashboard]
        A[Admin with CanPublish]
    end

    subgraph "content app"
        PV[views.public: HomeView, ContactView]
        AV[views.admin: section views, ServiceViewSet, PreviewView, OverviewView]
        SV[services.py: publish, assemble, notify]
        SEL[selectors.py: published and draft queries]
        SCH[schemas.py: section data serializers]
        TH[throttles.py]
        MD[(models: SiteSettings, HeroSection, AboutSection, Service, TeamSectionIntro, ContactMessage)]
    end

    subgraph "existing apps"
        PRJ[projects: public_projects]
        PRF[profiles: public team queryset]
        ACC[accounts: CanPublish, User]
        MAIL[Django mail backend]
        STO[Media storage: filesystem / s3 / cloudinary]
        CACHE[(Django cache)]
    end

    V --> PV
    M --> AV
    A --> AV
    PV --> SEL
    PV --> TH
    PV --> SV
    AV --> SV
    AV --> SCH
    SV --> SEL
    SEL --> MD
    SEL --> PRJ
    SEL --> PRF
    SV --> CACHE
    SV --> MAIL
    MD --> STO
    AV --> ACC
```

### File layout

```
backend/content/
  __init__.py, apps.py, admin.py
  models.py              # PublishableContent base + 5 content models + ContactMessage
  schemas.py             # Section data serializers (the JSON schemas) + publish completeness rules
  serializers.py         # Admin envelope serializers, public serializers, contact serializer, overview serializers
  selectors.py           # Query helpers: published_sections(), draft_sections(), featured_projects(), team_preview()
  services.py            # publish_*, unpublish_service, reorder_services, build_home_payload, send_contact_notification
  throttles.py           # ContactBurstThrottle, ContactThrottle
  validators.py          # validate_logo, plain-text and URL helpers
  views/{__init__,admin,public}.py
  urls/{__init__,admin,public}.py
  management/commands/send_pending_contact_notifications.py
  migrations/0001_initial.py   # committed
  tests/
```

Required changes outside `content/`:

- `backend/settings.py`: add `"content"` to `INSTALLED_APPS`. Add `"contact": "5/hour"` and `"contact_burst": "2/minute"` to `DEFAULT_THROTTLE_RATES`. Add `CONTACT_NOTIFICATION_EMAILS` (env list) and `CONTENT_HOME_CACHE_SECONDS` (env int, default 30).
- `backend/urls.py`: mount `content.urls.admin` under `api/admin/` and `content.urls.public` under `api/public/`.
- `backend/test_settings.py`: set `CONTENT_HOME_CACHE_SECONDS = 0` by default, so tests do not share cached payloads.
- `profiles/views/public.py`: extract the public team queryset into a function `public_team_profiles()`. This mirrors `projects.views.public.public_projects()`, which `content` imports directly. If this refactor is rejected, `content/selectors.py` repeats the filter `is_public=True, user__is_active=True`.

### Request flows

```mermaid
sequenceDiagram
    participant M as Member
    participant A as Admin
    participant API as content admin views
    participant S as services.py
    participant DB as Database
    participant C as Cache
    participant P as Public site

    M->>API: PATCH /api/admin/content/hero/ {headline}
    API->>S: update_draft(Hero, partial_data, user)
    S->>DB: lock row, merge, validate shape, revision += 1
    API-->>M: 200 {draft, published, state: modified, revision}
    P->>API: GET /api/public/home/
    API-->>P: published hero (unchanged)
    M->>API: GET /api/admin/content/preview/
    API-->>M: draft hero
    A->>API: POST /api/admin/content/hero/publish/ {revision}
    API->>S: publish_section(Hero, user, revision)
    S->>DB: atomic: lock, check revision, validate complete, copy draft to published
    S->>C: delete content:home:sections
    API-->>A: 200 {state: published}
    P->>API: GET /api/public/home/
    API-->>P: new hero
```

```mermaid
sequenceDiagram
    participant V as Visitor
    participant API as ContactView
    participant T as Throttles
    participant DB as Database
    participant Mail as Mail backend

    V->>API: POST /api/public/contact/
    API->>T: contact_burst, contact (per IP)
    alt rate exceeded
        API-->>V: 429
    end
    API->>API: validate (400 on error)
    alt honeypot filled
        API-->>V: 201 (nothing stored)
    end
    API->>DB: INSERT ContactMessage (notification_status=pending)
    API->>Mail: send_mail(...)
    alt mail ok
        API->>DB: status=sent
    else mail fails
        API->>DB: status=failed, error (truncated)
    end
    API-->>V: 201
```

## Components and Interfaces

### Component 1: Models (`content/models.py`)

**Purpose**: Store draft and published content and contact messages.

```python
class PublishableContent(models.Model):
    """Abstract base: one JSON document with a draft copy and a published copy."""

    draft_data = models.JSONField(default=dict, blank=True)
    published_data = models.JSONField(null=True, blank=True)  # NULL = never published / unpublished
    revision = models.PositiveIntegerField(default=1)         # +1 on every draft write
    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                                   on_delete=models.SET_NULL, related_name="+")
    published_at = models.DateTimeField(null=True, blank=True)
    published_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True,
                                     on_delete=models.SET_NULL, related_name="+")

    class Meta:
        abstract = True

    class State(models.TextChoices):
        UNPUBLISHED = "unpublished"   # published_data is NULL
        PUBLISHED = "published"       # live copy equals draft
        MODIFIED = "modified"         # live copy exists, draft differs

    @property
    def state(self) -> str: ...
    def snapshot(self) -> dict:
        """Everything that is compared and copied by publish. Overridden by SiteSettings to include the logo name."""

class SingletonContent(PublishableContent):
    singleton_key = models.PositiveSmallIntegerField(default=1, unique=True, editable=False)

    class Meta:
        abstract = True
        constraints = [models.CheckConstraint(
            condition=models.Q(singleton_key=1),   # use check= on Django 5.0
            name="%(app_label)s_%(class)s_singleton")]

    @classmethod
    def load(cls, *, for_update: bool = False): ...
    def delete(self, *args, **kwargs): raise ProtectedError("Singleton content cannot be deleted.", {self})

class SiteSettings(SingletonContent):
    draft_logo = models.ImageField(upload_to=content_logo_path, blank=True, null=True,
                                   validators=[FileExtensionValidator(ALLOWED_EXTENSIONS), validate_logo])
    published_logo = models.ImageField(upload_to=content_logo_path, blank=True, null=True)

class HeroSection(SingletonContent): ...
class AboutSection(SingletonContent): ...
class TeamSectionIntro(SingletonContent): ...

class Service(PublishableContent):
    created_at = models.DateTimeField(auto_now_add=True)
    class Meta:
        ordering = ["id"]            # display order is applied from JSON "order"
        indexes = [models.Index(fields=["published_at"])]

class ContactMessage(models.Model):
    class Notification(models.TextChoices):
        PENDING = "pending"; SENT = "sent"; FAILED = "failed"; SKIPPED = "skipped"

    name = models.CharField(max_length=100)
    email = models.EmailField(max_length=254)
    subject = models.CharField(max_length=150, blank=True)
    message = models.TextField(max_length=5000)
    service = models.ForeignKey(Service, null=True, blank=True, on_delete=models.SET_NULL,
                                related_name="contact_messages")
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.CharField(max_length=255, blank=True)
    is_read = models.BooleanField(default=False)
    notification_status = models.CharField(max_length=10, choices=Notification.choices,
                                           default=Notification.PENDING, db_index=True)
    notification_error = models.CharField(max_length=255, blank=True)
    notified_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at", "-id"]
```

**Responsibilities**:

- `state` is computed, never stored, so it cannot drift: `published_data is None` gives `unpublished`; `snapshot()` equal to the published snapshot gives `published`; otherwise `modified`.
- Singleton rows are created lazily by `load()`. No data migration seeds them.
- `ContactMessage.ip_address` and `user_agent` exist for abuse handling only. They are never serialized to any API. A retention rule (delete messages older than 12 months) is recommended but out of scope.
- Only `admin.py` (Django admin) can read and mark `ContactMessage` rows. A REST inbox is out of scope. `ModelAdmin` must make `ip_address` read-only and add no add permission.

### Component 2: Section schemas (`content/schemas.py`)

**Purpose**: Define the JSON schema of each section as a DRF serializer. This is the only code allowed to produce data that is stored or exposed.

```python
class StrictSerializer(serializers.Serializer):
    """Rejects keys that are not declared fields (DRF ignores them by default)."""
    def to_internal_value(self, data):
        unknown = set(data) - set(self.fields)
        if unknown:
            raise serializers.ValidationError({k: "Unknown field." for k in sorted(unknown)})
        return super().to_internal_value(data)

class SocialLinkItem(StrictSerializer):
    platform = serializers.ChoiceField(choices=SOCIAL_PLATFORMS)    # github, linkedin, twitter, facebook, instagram, youtube, other
    url = serializers.URLField(max_length=500)                       # http/https only (validate_http_url)

class SiteSettingsData(StrictSerializer):
    team_name = PlainTextField(max_length=100, allow_blank=True)
    contact_email = serializers.EmailField(allow_blank=True)
    phone = serializers.RegexField(r"^[0-9+()\-.\s]{3,30}$", allow_blank=True)
    social_links = SocialLinkItem(many=True, max_length=10)
    footer_text = PlainTextField(max_length=300, allow_blank=True)

class HeroData(StrictSerializer):
    headline = PlainTextField(max_length=120, allow_blank=True)
    subheadline = PlainTextField(max_length=300, allow_blank=True)
    cta_label = PlainTextField(max_length=40, allow_blank=True)
    cta_url = CtaUrlField(max_length=500, allow_blank=True)         # http(s) URL or a site-relative path starting with "/" or "#"

class ValueItem(StrictSerializer):
    title = PlainTextField(max_length=80)
    description = PlainTextField(max_length=300, allow_blank=True)

class AboutData(StrictSerializer):
    intro = PlainTextField(max_length=2000, allow_blank=True, style={"base_template": "textarea.html"})
    mission = PlainTextField(max_length=1000, allow_blank=True)
    vision = PlainTextField(max_length=1000, allow_blank=True)
    values = ValueItem(many=True, max_length=12)

class ServiceData(StrictSerializer):
    title = PlainTextField(max_length=100, allow_blank=True)
    description = PlainTextField(max_length=1000, allow_blank=True)
    technologies = TechnologyNames(max_length=20)                    # trimmed, case-insensitive de-dup, each <= 50 chars
    order = serializers.IntegerField(min_value=0, max_value=9999, default=0)

class TeamSectionData(StrictSerializer):
    heading = PlainTextField(max_length=100, allow_blank=True)
    intro = PlainTextField(max_length=500, allow_blank=True)

REQUIRED_TO_PUBLISH = {
    SiteSettingsData: ["team_name", "contact_email"],
    HeroData: ["headline"],
    AboutData: ["intro"],
    ServiceData: ["title", "description"],
    TeamSectionData: ["heading"],
}
MAX_SERVICES = 50
MAX_DRAFT_BYTES = 20_000
```

**Validation rules**:

- `PlainTextField` trims whitespace, applies `django.utils.html.strip_tags`, rejects NUL and other control characters (newlines allowed in the long-text fields only). Content is plain text. The frontend must render it as text, never as HTML.
- URLs allow only `http` and `https` (same rule as `_check_http_url` in `projects/serializers.py`). `javascript:` and `data:` URIs are rejected.
- Two-level validation. The shape is validated on every draft write: types, bounds, allowed keys. Blank values are allowed so drafts can be incomplete. `validate_publishable(serializer_cls, data)` checks the shape again and that every `REQUIRED_TO_PUBLISH` field is non-blank. It raises `ValidationError` on failure.
- Serialized `json.dumps(draft_data)` must be at most `MAX_DRAFT_BYTES`.

### Component 3: Publishing and aggregation service (`content/services.py`)

**Interface**:

```python
def update_draft(model, instance, data: dict, user, *, partial: bool, expected_revision: int | None = None) -> PublishableContent
def publish_section(model, instance_pk, user, *, expected_revision: int | None = None) -> PublishableContent
def publish_all_services(user) -> list[Service]
def unpublish_service(pk, user) -> Service
def reorder_services(ordered_ids: list[int], user) -> list[Service]
def set_draft_logo(user, upload) -> SiteSettings
def clear_draft_logo(user) -> SiteSettings
def build_home_payload(request) -> dict          # published
def build_preview_payload(request) -> dict       # draft, plus meta
def invalidate_home_cache() -> None
def submit_contact(validated: dict, request) -> ContactMessage | None
def send_contact_notification(message: ContactMessage) -> bool
```

**Responsibilities**: all write rules live here; views only parse requests and map exceptions to HTTP status codes.

### Component 4: Admin views (`content/views/admin.py`)

| Method and path | Permission | Purpose |
|---|---|---|
| `GET, PUT, PATCH /api/admin/content/site-settings/` | `IsAuthenticated` | Read envelope and edit the draft |
| `POST, DELETE /api/admin/content/site-settings/logo/` | `IsAuthenticated` | Upload or clear the draft logo (multipart field `logo`) |
| `POST /api/admin/content/site-settings/publish/` | `CanPublish` | Publish site settings, including the logo |
| `GET, PUT, PATCH /api/admin/content/hero/` and `POST .../hero/publish/` | edit: `IsAuthenticated`, publish: `CanPublish` | Hero section |
| `GET, PUT, PATCH /api/admin/content/about/` and `POST .../about/publish/` | same | About section |
| `GET, PUT, PATCH /api/admin/content/team-section/` and `POST .../team-section/publish/` | same | Team section intro |
| `GET, POST /api/admin/content/services/` | `IsAuthenticated` | List, create draft service |
| `GET, PUT, PATCH /api/admin/content/services/{id}/` | `IsAuthenticated` | Read, edit draft |
| `DELETE /api/admin/content/services/{id}/` | `CanPublish` | Delete immediately. It can affect the live site, so it needs publish rights. |
| `POST /api/admin/content/services/{id}/publish/` | `CanPublish` | Publish one service |
| `POST /api/admin/content/services/{id}/unpublish/` | `CanPublish` | Remove from the public site, keep draft |
| `POST /api/admin/content/services/reorder/` | `IsAuthenticated` | Set draft order. Body `{"ids": [3, 1, 2]}` must list every service exactly once. |
| `POST /api/admin/content/services/publish-all/` | `CanPublish` | Publish every service that is `modified` or `unpublished`, all-or-nothing |
| `GET /api/admin/content/preview/` | `IsAuthenticated` | Draft landing page |
| `GET /api/admin/overview/` | `IsAuthenticated` | Dashboard counts |

The service routes `reorder/` and `publish-all/` are `@action(detail=False)` routes. They are registered before the `{id}` routes and the viewset sets `lookup_value_regex = r"\d+"`, as `ProjectViewSet` does, so they do not collide with detail URLs.

Any permission failure returns 401 (no token) or 403 (member without `CanPublish`), via the existing handler. Missing rows return 404. A stale `revision` returns 409. A draft that fails the completeness rule at publish returns 400 with field errors.

Singleton views share one base class and are declared per section so drf-spectacular gets an explicit serializer for each:

```python
class SingletonSectionView(RetrieveUpdateAPIView):
    model: type[SingletonContent]
    data_serializer: type[StrictSerializer]
    envelope_serializer: type[Serializer]
    http_method_names = ["get", "put", "patch", "head", "options"]

    def get_permissions(self): return [IsAuthenticated()]
    def get_object(self): return self.model.load()
    def update(self, request, *args, **kwargs): ...   # calls services.update_draft

class HeroSectionView(SingletonSectionView): ...
class SingletonPublishView(GenericAPIView):  # permission_classes = [CanPublish]
    model: type[SingletonContent]
```

### Component 5: Public views (`content/views/public.py`)

```python
class PublicHomeView(APIView):        # GET /api/public/home/
    authentication_classes = []; permission_classes = [AllowAny]

class ContactView(APIView):           # POST /api/public/contact/
    authentication_classes = []; permission_classes = [AllowAny]
    throttle_classes = [ContactBurstThrottle, ContactThrottle]
```

`authentication_classes = []` follows the existing public views. An invalid or expired `Authorization` header on a public endpoint therefore cannot cause a 401.

### Component 6: Throttles (`content/throttles.py`)

```python
class _IPThrottle(SimpleRateThrottle):
    def get_cache_key(self, request, view):
        return self.cache_format % {"scope": self.scope, "ident": self.get_ident(request)}

class ContactBurstThrottle(_IPThrottle): scope = "contact_burst"   # "2/minute"
class ContactThrottle(_IPThrottle):      scope = "contact"         # "5/hour"
```

Rates are read from `DEFAULT_THROTTLE_RATES`, as the existing `password_reset` scope is. In deployment behind a proxy, set `REST_FRAMEWORK["NUM_PROXIES"]` so `get_ident` uses the real client IP. Without it, every visitor shares the proxy's IP.

## Data Models

### Stored JSON documents (`draft_data` and `published_data`)

```python
SiteSettingsData = {
    "team_name": str, "contact_email": str, "phone": str,
    "social_links": [{"platform": str, "url": str}],      # max 10
    "footer_text": str,
}                                                          # logo is a file column, not JSON
HeroData        = {"headline": str, "subheadline": str, "cta_label": str, "cta_url": str}
AboutData       = {"intro": str, "mission": str, "vision": str,
                   "values": [{"title": str, "description": str}]}      # max 12
ServiceData     = {"title": str, "description": str, "technologies": [str], "order": int}
TeamSectionData = {"heading": str, "intro": str}
```

`published_data` always has the same shape as the draft, and it is always produced by `publish_*` after validation. Nothing else writes it. There is no endpoint that accepts `published_data`.

### Admin envelope (every section and service)

```python
{
  "id": 1,                           # services only
  "draft": {...},                    # SiteSettings adds "logo_url": str | None
  "published": {...} | None,
  "state": "unpublished" | "published" | "modified",
  "revision": 4,
  "updated_at": "2025-01-01T10:00:00Z",
  "updated_by": 7 | None,            # user id
  "published_at": "..." | None,
  "published_by": 2 | None
}
```

### Public home response (`GET /api/public/home/`)

```python
{
  "site_settings": {"team_name": str, "logo_url": str | None, "contact_email": str,
                    "phone": str, "social_links": [{"platform": str, "url": str}],
                    "footer_text": str} | None,
  "hero":          {"headline": str, "subheadline": str, "cta_label": str, "cta_url": str} | None,
  "about":         {"intro": str, "mission": str, "vision": str,
                    "values": [{"title": str, "description": str}]} | None,
  "services":      [{"id": int, "title": str, "description": str,
                     "technologies": [str], "order": int}],        # sorted by (order, id)
  "team_section":  {"heading": str, "intro": str} | None,
  "featured_projects": [PublicProjectListSerializer],             # max 6, is_public & not archived & is_featured, newest first
  "team_preview":  [PublicTeamListSerializer]                     # max 6, public profiles of active users, display_order
}
```

A section that was never published is `null`. `services` and the two lists are `[]` when empty. Section keys are passed through the public data serializers, so a stray key in stored JSON can never be emitted. `featured_projects` and `team_preview` reuse the existing public serializers, so their field allow-lists stay in one place.

### Preview response (`GET /api/admin/content/preview/`)

Same keys as the home response, built from `draft_data` and `draft_logo`, plus:

```python
{
  "preview": True,
  "meta": {
    "sections": {"site_settings": {"state", "revision", "updated_at", "published_at", "publishable": bool}, "hero": {...}, "about": {...}, "team_section": {...}},
    "services": [{"id": int, "state": str, "revision": int, "publishable": bool}]
  },
  ...home keys...
}
```

Rules for preview:

- It shows what the site would look like if every draft were published. Services include every service row, even a never-published one, in draft order.
- It always shows the draft, even when a section is `published`. Projects and team are the same live public data as on the home page.
- `publishable` is `True` when `validate_publishable` passes for that draft. Only the preview and envelopes expose draft data, and they require authentication.

### Admin overview response (`GET /api/admin/overview/`)

```python
{
  "members":  {"total": int, "active": int, "public_profiles": int},
  "projects": {"total": int, "published": int, "draft": int, "archived": int, "featured": int},
  "content":  {"published": int, "modified": int, "unpublished": int, "total": int},   # sections + services
  "contact_messages": {"total": int, "unread": int, "notification_failed": int},
  "recent_profiles": [{"id": int, "full_name": str, "slug": str, "is_public": bool, "updated_at": str}],   # 5, newest update first
  "recent_projects": [{"id": int, "title": str, "slug": str, "status": str, "is_public": bool,
                       "is_featured": bool, "is_archived": bool, "updated_at": str}]                      # 5
}
```

Definitions: `projects.published` is `is_public and not is_archived`. `projects.draft` is `not is_public and not is_archived`. `published + draft + archived == total`. `content.total` counts the four singletons (existing rows or implied `unpublished` for rows not yet created) plus all services. Profile entries expose no email or other account field.

### Contact request and response

```python
# POST /api/public/contact/
{
  "name": str,          # 2-100
  "email": str,         # valid email, max 254
  "subject": str,       # optional, max 150
  "message": str,       # 10-5000
  "service": int | None,  # optional id of a PUBLISHED service
  "website": str        # honeypot: must be empty. Hidden in the form, name must look attractive to bots
}
# 201 {"detail": "Thanks, your message was received."}      (also returned for honeypot hits)
# 400 field errors | 429 throttled
```

**Validation rules**:

- Trim all strings. Reject control characters in `name`, `email` and `subject` (blocks header injection). `message` may contain newlines. Reject a message that has no letters or digits.
- `service` must reference a published service, otherwise 400 (`"Unknown service."`). A draft or unpublished service id must not be distinguishable from a missing one.
- The response never contains the stored id, email or IP.

### Database indexes and constraints

- `UNIQUE(singleton_key)` and `CHECK(singleton_key = 1)` on each of the four singleton tables.
- `ContactMessage`: indexes on `created_at` and `notification_status`.
- `Service.published_at` index. Public queries use `published_data__isnull=False`.

## Algorithmic Pseudocode

### Draft update

```python
@transaction.atomic
def update_draft(model, instance, data, user, *, partial, expected_revision=None):
    row = model.objects.select_for_update().get(pk=instance.pk)
    if expected_revision is not None and row.revision != expected_revision:
        raise RevisionConflict(row.revision)

    candidate = {**row.draft_data, **data} if partial else dict(data)
    validated = validate_shape(model.data_serializer, candidate)       # strict, bounded
    if len(json.dumps(validated)) > MAX_DRAFT_BYTES:
        raise ValidationError({"detail": "Content is too large."})

    row.draft_data = validated
    row.revision += 1
    row.updated_by = user
    row.save(update_fields=["draft_data", "revision", "updated_by", "updated_at"])   # never touches published_data
    return row
```

**Preconditions:**
- `data` is the already-parsed request body and `user` is authenticated.
- The caller has `IsAuthenticated`.

**Postconditions:**
- `published_data`, `published_at`, `published_logo` are unchanged.
- `revision` increased by exactly 1 on success. On any exception nothing changed.
- `draft_data` passes `validate_shape`.

**Loop Invariants:** N/A

### Publish one section or service

```python
@transaction.atomic
def publish_section(model, pk, user, *, expected_revision=None):
    row = model.objects.select_for_update().get(pk=pk)          # singleton: load(for_update=True)
    if expected_revision is not None and row.revision != expected_revision:
        raise RevisionConflict(row.revision)

    data = validate_publishable(model.data_serializer, row.draft_data)    # raises ValidationError

    row.published_data = copy.deepcopy(data)
    row.published_at = timezone.now()
    row.published_by = user
    old_logo = None
    if isinstance(row, SiteSettings):
        old_logo = row.published_logo.name
        row.published_logo.name = row.draft_logo.name            # copy the reference, not the bytes
    row.save()

    transaction.on_commit(invalidate_home_cache)
    if old_logo and old_logo != row.published_logo.name and old_logo != row.draft_logo.name:
        transaction.on_commit(lambda: default_storage.delete(old_logo))
    return row
```

**Preconditions:**
- Caller passed `CanPublish`.
- Row exists (404 otherwise).

**Postconditions:**
- On success, `row.state == "published"` and `row.published_data == validate(row.draft_data)`.
- On failure (validation, conflict, DB error) the database is unchanged and the cache is not invalidated.
- Publishing twice with no draft edit between is idempotent except for `published_at`.
- The cache is invalidated only after commit.

### Publish all services (and reorder)

```python
@transaction.atomic
def publish_all_services(user):
    rows = list(Service.objects.select_for_update().order_by("id"))
    errors = {}
    for row in rows:
        # INVARIANT: every row before this one is either already in sync or has a validated payload ready.
        try:
            row._validated = validate_publishable(ServiceData, row.draft_data)
        except ValidationError as exc:
            errors[row.pk] = exc.detail
    if errors:
        raise PublishBlocked(errors)                    # 400 {"services": {"3": {...}}}, nothing written

    now = timezone.now()
    for row in rows:
        if row.published_data != row._validated:        # skip unchanged rows
            row.published_data, row.published_at, row.published_by = row._validated, now, user
            row.save(update_fields=["published_data", "published_at", "published_by", "updated_at"])
    transaction.on_commit(invalidate_home_cache)
    return rows

@transaction.atomic
def reorder_services(ordered_ids, user):
    rows = {r.pk: r for r in Service.objects.select_for_update()}
    if sorted(ordered_ids) != sorted(rows):
        raise ValidationError({"ids": "Provide every service id exactly once."})
    for index, pk in enumerate(ordered_ids):
        row = rows[pk]
        if row.draft_data.get("order") != index:
            row.draft_data = {**row.draft_data, "order": index}
            row.revision += 1; row.updated_by = user
            row.save(update_fields=["draft_data", "revision", "updated_by", "updated_at"])
    return [rows[i] for i in ordered_ids]
```

**Preconditions:**
- `reorder_services`: caller authenticated. `publish_all_services`: caller has `CanPublish`.

**Postconditions:**
- `publish_all_services` either publishes every changed row or none (single transaction, all validation done before the first write).
- `reorder_services` writes only drafts. The public order changes only after `publish_all_services` (or publishing each service).
- Publishing a single service copies its own `order` only. Public output sorts by `(order, id)`, so a partially published reorder is stable and deterministic.

**Loop Invariants:**
- First loop: no database writes occur, so the transaction can still abort cleanly.
- Second loop: every row already visited holds `published_data == validated draft`.

### Unpublish and delete

```python
@transaction.atomic
def unpublish_service(pk, user):
    row = Service.objects.select_for_update().get(pk=pk)
    row.published_data = None; row.published_at = None; row.published_by = None
    row.save(update_fields=["published_data", "published_at", "published_by", "updated_at"])
    transaction.on_commit(invalidate_home_cache)
    return row
```

Deleting a service (`perform_destroy`) also calls `transaction.on_commit(invalidate_home_cache)`. Existing `ContactMessage.service` links are set to NULL.

### Logo upload

```python
@transaction.atomic
def set_draft_logo(user, upload):
    row = SiteSettings.load(for_update=True)
    validate_logo(upload)                              # size, real image content, JPEG/PNG/WebP only
    old = row.draft_logo.name
    row.draft_logo.save(content_logo_path(row, upload.name), upload, save=False)   # random uuid name
    row.revision += 1; row.updated_by = user
    row.save(update_fields=["draft_logo", "revision", "updated_by", "updated_at"])
    if old and old != row.published_logo.name:         # the live logo must survive
        transaction.on_commit(lambda: default_storage.delete(old))
    return row
```

`clear_draft_logo` sets `draft_logo = None` and applies the same deletion guard. Clearing the draft logo and publishing removes the live logo (`published_logo = None`). `validate_logo` is the `profiles.validators.validate_profile_photo` check, bounded by `LOGO_MAX_BYTES` (env, default 2 MB). SVG is not accepted, because it can carry scripts. The stored file name is random, so the client file name is never echoed. If the DB save fails after the file was stored, the orphan file is deleted in the exception path.

### Home and preview assembly

```python
def build_home_payload(request):
    sections = cache.get(HOME_CACHE_KEY)
    if sections is None:
        sections = published_sections()                          # 5 queries, plain dicts, relative logo URL
        if settings.CONTENT_HOME_CACHE_SECONDS:
            cache.set(HOME_CACHE_KEY, sections, settings.CONTENT_HOME_CACHE_SECONDS)
    return {**absolutize(sections, request),                     # logo URL made absolute per request
            "featured_projects": PublicProjectListSerializer(featured_projects(), many=True, context={"request": request}).data,
            "team_preview": PublicTeamListSerializer(team_preview(), many=True, context={"request": request}).data}

def published_sections():
    out = {}
    for key, model, serializer in SINGLETONS:                    # site_settings, hero, about, team_section
        row = model.objects.filter(singleton_key=1, published_data__isnull=False).first()
        out[key] = serializer(row.published_data).data if row else None
    services = Service.objects.filter(published_data__isnull=False)
    out["services"] = sorted((public_service(r) for r in services), key=lambda s: (s["order"], s["id"]))
    return out
```

`build_preview_payload` is the same function with `draft_data` and `draft_logo`, every service row, no cache read or write, and the `meta` block.

**Preconditions:** none for home. Preview requires an authenticated user.

**Postconditions:**
- Home output is derived only from `published_data`, `published_logo`, public projects and public profiles. `draft_data` and `draft_logo` are never read on this path.
- The cache holds only published payloads, so a cache hit cannot leak a draft.
- Query count on a cache miss is at most 10: 4 singletons, 1 services, 3 for featured projects (projects, technologies, images), 1 for the team preview. On a hit it is at most 4.

### Contact submission

```python
def submit_contact(validated, request):
    if validated.get("website"):                       # honeypot
        logger.info("contact honeypot hit from %s", client_ip(request))
        return None                                    # caller still returns the normal 201

    message = ContactMessage.objects.create(
        name=validated["name"], email=validated["email"], subject=validated["subject"],
        message=validated["message"], service=validated.get("service"),
        ip_address=client_ip(request), user_agent=request.META.get("HTTP_USER_AGENT", "")[:255])
    send_contact_notification(message)                 # never raises
    return message

def send_contact_notification(message):
    recipients = settings.CONTACT_NOTIFICATION_EMAILS or published_contact_email()
    if not recipients:
        message.notification_status = SKIPPED
    else:
        try:
            send_mail(subject=one_line(f"[Contact] {message.subject or 'New inquiry'} from {message.name}")[:200],
                      message=render_plain_body(message),         # plain text only
                      from_email=settings.DEFAULT_FROM_EMAIL, recipient_list=recipients,
                      fail_silently=False)                        # reply_to via EmailMessage: [message.email]
            message.notification_status, message.notified_at = SENT, timezone.now()
        except Exception as exc:
            logger.exception("Contact notification failed for message id=%s", message.pk)
            message.notification_status, message.notification_error = FAILED, str(exc)[:255]
    message.save(update_fields=["notification_status", "notification_error", "notified_at"])
    return message.notification_status == SENT
```

**Postconditions:**
- A valid, non-honeypot submission always results in exactly one stored `ContactMessage`, whether or not the email succeeds.
- A honeypot submission stores nothing and returns the same response as a successful one.
- The visitor's address is only used as `Reply-To`, never as `From`. All header values are single-line.
- Recipients fall back to the published `site_settings.contact_email` when `CONTACT_NOTIFICATION_EMAILS` is empty.

The management command `send_pending_contact_notifications` retries rows with `notification_status in (pending, failed)`, oldest first, with a limit. It exists so a mail outage can be recovered without data loss. The email is sent synchronously in the request, which adds SMTP latency. A task queue is a possible later change, and the stored status makes that move easy.

## Example Usage

```python
# Member edits a draft. The public home response is unchanged.
client.force_authenticate(member)
client.patch("/api/admin/content/hero/", {"headline": "Draft headline"}, format="json")
assert client.get("/api/public/home/").json()["hero"] is None

# Member cannot publish.
assert client.post("/api/admin/content/hero/publish/").status_code == 403

# Admin publishes, optionally pinning the revision the admin reviewed.
client.force_authenticate(admin)
r = client.post("/api/admin/content/hero/publish/", {"revision": 2}, format="json")
assert r.status_code == 200 and r.json()["state"] == "published"
assert client.get("/api/public/home/").json()["hero"]["headline"] == "Draft headline"

# Editing again creates a pending change. The live copy stays.
client.patch("/api/admin/content/hero/", {"headline": "Newer"}, format="json")
assert client.get("/api/admin/content/hero/").json()["state"] == "modified"
assert client.get("/api/public/home/").json()["hero"]["headline"] == "Draft headline"
assert client.get("/api/admin/content/preview/").json()["hero"]["headline"] == "Newer"

# Visitor contact form.
anon = APIClient()
r = anon.post("/api/public/contact/", {"name": "Ada", "email": "ada@example.com",
              "message": "We need a mobile app.", "website": ""}, format="json")
assert r.status_code == 201 and ContactMessage.objects.count() == 1
```

## Correctness Properties

For all sections `s` in {SiteSettings, Hero, About, TeamSectionIntro} and all services `v`:

### Property 1: Draft isolation

For any sequence of draft writes (PATCH, PUT, logo upload, reorder, service create), `s.published_data`, `s.published_logo` and the public home response are identical before and after.

**Validates: Requirements 4.1, 4.2, 6.7**

### Property 2: Publish copies the draft

After a successful publish, `s.published_data == validate(s.draft_data)` and `s.state == "published"`. The public home section equals the public serialization of that data.

**Validates: Requirements 5.1, 5.8**

### Property 3: Publish is atomic

If publish fails for any reason (validation, revision conflict, error in `publish_all_services`), no row changed and the home cache was not invalidated. `publish_all_services` leaves either all changed services published or none.

**Validates: Requirements 5.3, 5.4, 5.6, 6.8, 6.9**

### Property 4: No draft leakage

For any draft containing a unique marker string, the marker never appears in the body of `GET /api/public/home/` (cached or not) while the marker is draft-only. The same holds for any published value that was later overwritten in the draft. Anonymous `GET /api/admin/content/preview/` returns 401.

**Validates: Requirements 4.3, 4.4, 4.5, 8.9, 10.3**

### Property 5: Public allow-list

Every key in the home response (recursively) belongs to the documented allow-list, even if `published_data` is manually corrupted with extra keys.

**Validates: Requirements 9.4**

### Property 6: Authorization

A member (non-admin) or anonymous user cannot change any `published_data`, `published_logo`, or delete a service. Responses are 403 and 401 respectively, and the data is unchanged.

**Validates: Requirements 15.1, 15.2, 15.3, 15.4**

### Property 7: Singleton

For each singleton model, `count() <= 1` always. A direct second `create()` raises `IntegrityError`, and `delete()` raises.

**Validates: Requirements 1.2, 1.5, 1.6**

### Property 8: Schema

A draft containing an unknown key, an out-of-bound length, a non-http(s) URL, or HTML tags is rejected (400) or normalized (tags stripped) and never stored as submitted. Every stored `draft_data` and `published_data` satisfies its serializer.

**Validates: Requirements 3.4, 3.5, 3.6, 3.7, 3.9, 3.10, 3.11, 3.15, 3.16**

### Property 9: Unpublish

After `unpublish_service`, `v` is absent from the public home response and still present in preview and admin list. Its draft is unchanged.

**Validates: Requirements 6.2, 6.3**

### Property 10: Ordering

Public `services` are sorted by `(order, id)`, and `reorder` followed by `publish-all` makes the public order equal the submitted `ids` order.

**Validates: Requirements 6.5, 6.10, 6.11**

### Property 11: Preview mirrors draft

The preview home keys equal the home keys. Preview section values equal `draft_data` for every section and every service, and `meta` flags `modified` correctly.

**Validates: Requirements 8.1, 8.2, 8.3, 8.4, 8.5**

### Property 12: Revision

Every successful draft write increments `revision` by exactly 1. Publishing with a stale `revision` returns 409 and changes nothing.

**Validates: Requirements 3.2, 3.13, 5.4**

### Property 13: Contact storage

A valid non-honeypot submission creates exactly one `ContactMessage`. An invalid, honeypot or throttled submission creates none. Honeypot responses equal the success response in status and body.

**Validates: Requirements 12.1, 12.2, 12.3, 12.4, 12.5, 13.1, 13.2**

### Property 14: Contact email failure

When the mail backend raises, the response is still 201, the row exists with `notification_status == "failed"`, and no exception details appear in the response.

**Validates: Requirements 14.1, 14.3, 14.4**

### Property 15: Overview consistency

`projects.published + projects.draft + projects.archived == projects.total`. `content.published + content.modified + content.unpublished == content.total`. Counts match what the model queries return. No email or password data appears in the response.

**Validates: Requirements 11.3, 11.5, 11.9**

### Property 16: Computed state

For any Content_Item with any Draft_Data and any Published_Data (including null), `state` is `unpublished` when published is null, `published` when the published snapshot equals the draft snapshot, and `modified` otherwise.

**Validates: Requirements 2.4, 2.5, 2.6, 2.7**

## Error Handling

### Invalid section data
**Condition**: Unknown key, over-length value, bad URL, wrong type on a draft write.
**Response**: 400 with DRF field errors, for example `{"cta_url": ["Only http and https URLs are allowed."]}`. The draft is unchanged.
**Recovery**: Client corrects the input.

### Incomplete draft at publish
**Condition**: A required field is blank (`REQUIRED_TO_PUBLISH`).
**Response**: 400 with field errors. For `publish-all`, `{"services": {"<id>": {...}}}`. Nothing is published.
**Recovery**: Complete the draft and publish again. The preview `meta.*.publishable` shows this beforehand.

### Stale revision
**Condition**: `revision` in the publish or edit body does not match the current row.
**Response**: 409 `{"detail": "The content changed since you loaded it.", "revision": <current>}`.
**Recovery**: Reload, review, publish again.

### Permission errors
**Condition**: No token (401), member without `CanPublish` calling publish, unpublish, publish-all or delete (403).
**Response**: Standard DRF error body. Nothing changes.

### Logo upload errors
**Condition**: File too large, not a real JPEG/PNG/WebP, or disallowed extension.
**Response**: 400 `{"logo": ["..."]}`. Messages come from the existing validator. Existing draft and live logos are untouched.

### Contact errors
**Condition**: Invalid fields: 400. Rate exceeded: 429 with `Retry-After`. Unknown or unpublished `service`: 400. Mail backend failure: 201, row marked `failed`, exception logged server-side.
**Recovery**: Operators run `send_pending_contact_notifications`. The `notification_failed` count is visible in the admin overview.

### Cache failure
**Condition**: Cache backend unavailable.
**Response**: Treated as a miss. The home response is built from the database. Errors from `cache.get/set/delete` are caught and logged, not raised.

## Testing Strategy

Run with `python manage.py test --settings=backend.test_settings`. Tests use Django `TestCase` and DRF `APIClient`, in `content/tests/`. Every test class clears the cache in `setUp` so the throttle and home caches never leak between tests.

### Unit Testing Approach

| File | Covers |
|---|---|
| `test_models.py` | Singleton `load()`, second create raises `IntegrityError`, delete blocked, `state` transitions, `snapshot()` includes the logo |
| `test_schemas.py` | Per-section validation: unknown keys, bounds, URL schemes, tag stripping, control characters, `MAX_DRAFT_BYTES`, publish completeness |
| `test_draft_publish_separation.py` | Properties 1–4, 6, 9, 11, 12 through the API (see below) |
| `test_publish_atomicity.py` | Property 3: publish-all with one invalid service writes nothing. Simulated error mid-transaction (patched `save`) rolls back. Cache is not invalidated on failure |
| `test_services_api.py` | CRUD, per-service publish and unpublish, delete needs `CanPublish`, reorder validation, publish-all, ordering (Property 10) |
| `test_logo.py` | Upload validation (reuse of image fixtures), draft vs live logo isolation, old-file cleanup guard, publish copies reference, clear and publish removes live logo |
| `test_public_home.py` | Response shape and allow-list (Property 5), `null` for unpublished sections, featured projects exclude non-public or archived, team preview excludes private profiles and inactive users, query-count bounds with `assertNumQueries`-style ceilings, cache hit and invalidation with `override_settings(CONTENT_HOME_CACHE_SECONDS=60)` |
| `test_preview.py` | Auth required (401), draft values shown, `meta` correct, `Cache-Control: no-store` |
| `test_overview.py` | Counts (Property 15) with mixed fixtures, recent lists limited to 5 and ordered, no sensitive fields, 401 anonymous, query-count ceiling |
| `test_contact.py` | Valid submission stores and emails (`mail.outbox`), validation errors, header-injection input rejected, honeypot (Property 13), throttle 429 on the 3rd request in a minute (burst) and the 6th in an hour, mail failure (Property 14, `EMAIL_BACKEND` raising), unpublished `service` rejected, no private data in response |
| `test_command_contact.py` | Retry command sends failed rows and updates status |
| `test_schema_generation.py` | Extend the existing smoke check so `spectacular --fail-on-warn` passes with the new views and serializers |

Draft/publish separation tests (the key suite). Each one runs for all four singletons and for services:

- Create or edit a draft containing a sentinel such as `"DRAFT-ONLY-7f3a"`. Assert the sentinel is absent from `/api/public/home/`, present in preview and the admin envelope.
- Publish value A, edit the draft to B, then assert public shows A and `state == "modified"`. Publish again, then public shows B.
- Member PATCH succeeds (200), member publish gives 403, public output is unchanged in both cases.
- Anonymous PATCH and preview give 401.
- With the cache enabled, warm the cache, publish, and assert the next home call shows the new value. Edit the draft only and assert the cached response is untouched.

### Property-Based Testing Approach

**Property Test Library**: `hypothesis`. It is already used in this project (see `accounts/tests/test_property_*.py` and the `.hypothesis` directory), with `hypothesis.extra.django.TestCase` or the same style as those files.

Property tests in `content/tests/test_property_*.py`:

- **Draft isolation (P1)**: generate a published baseline, then a random sequence (1–8) of draft operations (patch hero, patch about, create/patch/reorder services, upload logo). Assert the public home body is byte-for-byte equal before and after.
- **Publish copies draft (P2)**: generate arbitrary valid section data (strategies built from the schema bounds). After patch and publish, `published_data == validated draft` and the public section equals the draft.
- **No leakage (P4)**: generate random draft strings, publish nothing, and assert none appears in the home body. Then publish an older value, overwrite the draft, and assert only the older value appears.
- **Schema rejection (P8)**: generate dictionaries with random extra keys, oversized strings, and non-http schemes. Assert 400 and that the row is unchanged.
- **Ordering (P10)**: generate permutations of N services. After reorder and publish-all, the public ids equal the permutation.
- **Contact validation (P13)**: generate invalid payloads (short names, CR/LF in subject, bad emails, long messages). Assert 400 and zero rows. Generate valid payloads and assert exactly one row.

Use small `max_examples` (for example 25) and `deadline=None`, as the existing property tests do, to keep the suite fast.

### Integration Testing Approach

- Schema smoke test (`spectacular --fail-on-warn`) covers every new view, with explicit `extend_schema` for the action endpoints and `request=None` where there is no body, as in `projects/views/admin.py`.
- `makemigrations --check --dry-run` in the test run ensures migrations are committed.
- A full flow test: member edits all sections, admin previews, publishes all, visitor reads home, visitor submits contact, admin reads overview.

## Performance Considerations

- The home endpoint does at most 10 queries on a miss and about 4 on a hit. The sections are small rows, and services are capped at 50.
- The sections cache TTL is `CONTENT_HOME_CACHE_SECONDS` (default 30). The default Django cache is `LocMemCache`, which is per process. After a publish, other workers may serve the old copy for up to the TTL. For immediate global invalidation, configure a shared cache (Redis or Memcached) in `CACHES`. The setting `0` disables caching.
- Overview runs about 10 small queries: aggregate counts use `Count(..., filter=...)` in one query per table, and content state counts compare JSON in Python over at most 54 rows.
- Contact notification is synchronous. A slow SMTP server delays the visitor's response. Set a mail timeout (`EMAIL_TIMEOUT`) and consider a task queue later.

## Security Considerations

- **Public data**: Public output goes through explicit data serializers and the existing public project and team serializers. Admin envelopes and preview are authenticated. There is no endpoint that writes `published_data` directly.
- **Content injection**: All text is stored as plain text with tags stripped and control characters rejected. Only `http` and `https` URLs are accepted (and site-relative `/` or `#` for `cta_url`). The frontend must not render these values as HTML.
- **Uploads**: The logo is validated by real image content, with a size limit and an extension allow-list. SVG is rejected. Files get random names. Storage follows the existing `MEDIA_STORAGE` setting.
- **Abuse protection (contact)**: Per-IP throttles on two windows, honeypot field, bounded field lengths, control-character rejection, no echo of stored data. Throttle correctness depends on `NUM_PROXIES` being set behind a proxy. Throttle state in `LocMemCache` is per process, so a shared cache is recommended in production. CAPTCHA and duplicate-message suppression are not included. They can be added if spam appears.
- **Email**: Visitor input is used only in a plain-text body, in a single-line subject, and as `Reply-To`. `From` is always `DEFAULT_FROM_EMAIL`.
- **Privacy**: `ip_address` and `user_agent` are stored for abuse handling, are never serialized, and should follow a retention policy. `ContactMessage` is readable only through Django admin.
- **Authorization**: Editing drafts needs only authentication, which matches how projects work. Publishing, unpublishing, bulk publishing and deleting services need `CanPublish` (admin role, active user).

## Dependencies

- Existing: Django 5, Django REST Framework, drf-spectacular, `djangorestframework-simplejwt`, Pillow (image validation), `django-environ`, `hypothesis` (property tests).
- Internal: `accounts.permissions.CanPublish`, `profiles.validators` (image check), `profiles.models.MemberProfile`, `projects.views.public.public_projects`, `projects.serializers.PublicProjectListSerializer`, `profiles.serializers.PublicTeamListSerializer`, `accounts.models.User`.
- No new third-party packages. `backend/requirements.txt` is currently empty in the repository, so versions are not pinned there. No change is needed for this feature.
- New configuration: `CONTACT_NOTIFICATION_EMAILS`, `CONTENT_HOME_CACHE_SECONDS`, `LOGO_MAX_BYTES`, and the throttle rates `contact` and `contact_burst`. Add them to `backend/.env.example`.

## Open Items and Assumptions

- Assumed: any authenticated active member may edit drafts (as for projects), and only admins publish.
- Assumed: the logo limit (2 MB) and the 50-service cap are acceptable. Both are constants.
- Not included: a REST API to read or manage contact messages, discard-draft, version history, and per-section unpublish for the four singletons. These can be added without changing the model.
- Hero images and other media are not part of this spec.
