# API Reference (for frontend developers)

Base URL (local): `http://127.0.0.1:8000`. Interactive docs: `/api/docs/` (Swagger), raw schema: `/api/schema/`.

## Conventions

- **Format:** JSON (`Content-Type: application/json`). File uploads use `multipart/form-data`.
- **Trailing slash is required** on every URL (`/api/auth/login/`, not `/api/auth/login`).
- **Auth:** `Authorization: Bearer <access_token>` on all `/api/admin/*` endpoints. `/api/public/*` needs no token.
- **Roles:** `admin` and `member`. Anything marked **admin** returns `403` for a member. Missing or expired token returns `401`.
- **Lists** are plain arrays (no pagination).
- **Errors:** `400` returns `{"field": ["message"]}`, other errors return `{"detail": "message"}`.
- **Status codes:** `200` ok, `201` created, `204` deleted, `205` logged out, `400` validation, `401` not logged in, `403` not allowed, `404` not found, `409` revision conflict, `429` rate limited.
- **Images:** upload fields return URLs. Allowed types are JPEG, PNG and WebP.

---

## 1. Auth

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/login/` | none | Body `{email, password}`. Returns `{access, refresh, user:{id,email,full_name,role}}`. |
| POST | `/api/auth/refresh/` | none | Body `{refresh}`. Returns a new `{access}`. |
| POST | `/api/auth/logout/` | token | Body `{refresh}`. Blacklists the refresh token. Returns `205`. |
| POST | `/api/auth/password-reset/` | none | Body `{email}`. Always `200`, sends a reset email if the account exists. Limited to 5/hour. |
| POST | `/api/auth/password-reset/confirm/` | none | Body `{uid, token, new_password}`. The email link is `FRONTEND_BASE_URL/reset-password?uid=..&token=..`. Also used by invited members to set their first password. |

Access tokens are short-lived (15 min by default). On a `401`, call refresh once, then retry.

## 2. Members and profiles

| Method | Path | Who | Description |
|---|---|---|---|
| GET | `/api/admin/members/?search=` | any user | Team directory. Search by name, title or skill. |
| POST | `/api/admin/members/invite/` | admin | Body `{email, full_name, role?}`. Creates an inactive member and emails a set-password link. |
| POST | `/api/admin/members/{id}/deactivate/` | admin | Disables the account. |
| GET / PATCH | `/api/admin/members/{id}/profile/` | admin | Read or edit any member's profile. |
| GET / PATCH | `/api/admin/me/profile/` | any user | Read or edit your own profile. |

Profile fields: `full_name`, `title`, `bio`, `photo` (file), `is_public`, `skills` (array of strings), `social_links` (array of `{platform, url}`; platform is `github`, `linkedin`, `portfolio`, `twitter` or `other`). Send `multipart/form-data` when uploading a photo.

## 3. Projects (admin area)

Any logged-in user can create and edit. Publish, archive and feature actions are **admin**.

| Method | Path | Who | Description |
|---|---|---|---|
| GET | `/api/admin/projects/?search=&is_public=&is_featured=&is_archived=&status=&type=` | any user | List projects. Boolean filters take `true` or `false`. |
| POST | `/api/admin/projects/` | any user | Create. Body: `title` (required), `type` (`project`\|`product`), `short_description`, `description`, `status` (`in_progress`\|`completed`), `demo_url`, `repo_url`, `technologies` (array of strings), `contributors` (array of member profile ids). |
| GET / PUT / PATCH | `/api/admin/projects/{id}/` | any user | Read or update. |
| DELETE | `/api/admin/projects/{id}/` | admin | Delete. |
| POST | `/api/admin/projects/{id}/publish/` | admin | Make visible on the public site (fails if archived). |
| POST | `/api/admin/projects/{id}/unpublish/` | admin | Hide from the public site. |
| POST | `/api/admin/projects/{id}/feature/` and `/unfeature/` | admin | Mark or unmark as featured (shown on the home page). |
| POST | `/api/admin/projects/{id}/archive/` and `/unarchive/` | admin | Archive or restore. |
| POST | `/api/admin/projects/{id}/images/` | any user | Multipart `{image, order?}`. Adds a gallery image. |
| PATCH | `/api/admin/projects/{id}/images/{image_id}/` | any user | Body `{order}`. Reorders an image. |
| DELETE | `/api/admin/projects/{id}/images/{image_id}/` | any user | Remove an image. |

## 4. Landing page content (admin area)

Each editable section has a **draft** and a **published** copy. Edits only change the draft. Public visitors see the published copy until someone publishes.

**Sections:** `site-settings`, `hero`, `about`, `team-section`.

| Method | Path | Who | Description |
|---|---|---|---|
| GET | `/api/admin/content/{section}/` | any user | Returns the section envelope (see below). |
| PUT | `/api/admin/content/{section}/` | any user | Replace the draft. |
| PATCH | `/api/admin/content/{section}/` | any user | Merge fields into the draft. |
| POST | `/api/admin/content/{section}/publish/` | admin | Copy the draft to live. Fails with `400` if required fields are empty. |
| POST | `/api/admin/content/site-settings/logo/` | any user | Multipart `{logo}`. Sets the draft logo (max 2 MB, JPEG/PNG/WebP, no SVG). |
| DELETE | `/api/admin/content/site-settings/logo/` | any user | Clears the draft logo. |

**Envelope** (all sections and services): `{draft, published, state, revision, updated_at, updated_by, published_at, published_by}`.
`state` is `unpublished` (never published), `published` (draft equals live) or `modified` (draft differs from live). Site settings also return `logo_url` inside `draft` and `published`.

**Editing safely:** include `expected_revision` (the `revision` you last read) in a PUT or PATCH body. If someone else saved in between you get `409` with `{detail, current_revision}`. The publish endpoints accept `{revision}` the same way. Both are optional.

**Section fields**

| Section | Fields | Required to publish |
|---|---|---|
| `site-settings` | `team_name`, `contact_email`, `phone`, `social_links` (`[{platform, url}]`, max 10), `footer_text` | `team_name`, `contact_email` |
| `hero` | `headline`, `subheadline`, `cta_label`, `cta_url` (http(s) URL, `/path` or `#anchor`) | `headline` |
| `about` | `intro`, `mission`, `vision`, `values` (`[{title, description}]`, max 12) | `intro` |
| `team-section` | `heading`, `intro` | `heading` |
| service | `title`, `description`, `technologies` (max 20 strings), `order` | `title`, `description` |

Unknown fields, HTML tags, control characters and non-http(s) URLs are rejected or cleaned. Drafts are limited to 20,000 bytes.

### Services

| Method | Path | Who | Description |
|---|---|---|---|
| GET | `/api/admin/content/services/` | any user | All services (drafts included) in draft order. |
| POST | `/api/admin/content/services/` | any user | Create a draft service. Maximum 50. |
| GET / PUT / PATCH | `/api/admin/content/services/{id}/` | any user | Read or edit. |
| DELETE | `/api/admin/content/services/{id}/` | admin | Delete. |
| POST | `/api/admin/content/services/{id}/publish/` | admin | Publish one service. |
| POST | `/api/admin/content/services/{id}/unpublish/` | admin | Take it off the public site. The draft is kept. |
| POST | `/api/admin/content/services/publish-all/` | admin | Publish every changed service, all or nothing. On `400`, errors come back as `{"services": {"<id>": {...}}}`. |
| POST | `/api/admin/content/services/reorder/` | any user | Body `{"ids": [3,1,2]}`. Must list every service id exactly once. Takes effect publicly after publish. |

### Preview and dashboard

| Method | Path | Who | Description |
|---|---|---|---|
| GET | `/api/admin/content/preview/` | any user | Same shape as the public home response but built from **drafts**, with `preview: true` and a `meta` block (state, revision, `publishable` per section and service). Never cached. |
| GET | `/api/admin/overview/` | any user | Dashboard counts: members, projects (published, draft, archived, featured), content states, contact messages (total, unread, notification_failed), plus 5 recent profiles and projects. |

## 5. Public API (no token)

| Method | Path | Description |
|---|---|---|
| GET | `/api/public/health/` | Health check. |
| GET | `/api/public/home/` | Everything for the landing page in one call (see below). Cached up to 30 seconds. |
| GET | `/api/public/projects/?type=&featured=` | Published, unarchived projects. `type` is `project` or `product`, `featured` is `true` or `false`. |
| GET | `/api/public/projects/{slug}/` | One project with images, technologies and contributors. |
| GET | `/api/public/team/` | Public team members: `slug, full_name, title, photo`. |
| GET | `/api/public/team/{slug}/` | Member detail: bio, skills, social links and their published projects. |
| POST | `/api/public/contact/` | Contact form (see below). |

### Home response

```json
{
  "site_settings": {"team_name": "", "contact_email": "", "phone": "", "social_links": [], "footer_text": "", "logo_url": null},
  "hero": {"headline": "", "subheadline": "", "cta_label": "", "cta_url": ""},
  "about": {"intro": "", "mission": "", "vision": "", "values": []},
  "team_section": {"heading": "", "intro": ""},
  "services": [{"id": 1, "title": "", "description": "", "technologies": [], "order": 0}],
  "featured_projects": [],
  "team_preview": []
}
```

A section is `null` until it has been published once. `services` is `[]` when none are published. `featured_projects` and `team_preview` hold up to 6 items each. `logo_url` is an absolute URL or `null`. Render sensible empty states for `null` sections.

### Contact form

`POST /api/public/contact/`

| Field | Rules |
|---|---|
| `name` | required, 2-100 characters, single line |
| `email` | required, valid email |
| `subject` | optional, up to 150 characters, single line |
| `message` | required, 10-5000 characters, must contain a letter or digit |
| `service` | optional, id of a published service |
| `website` | **honeypot**: render it as a hidden field and leave it empty. Real users never fill it. |

- Success: `201` with `{"detail": "Thanks, your message was received."}`. Bots that fill `website` get the same response.
- `400` field errors. An unknown or unpublished `service` returns `"Unknown service."`.
- `429` when over the limit (2 per minute and 5 per hour per IP). Read the `Retry-After` header (seconds).
- A failed notification email never changes the response.

---

## Typical frontend flows

- **Landing page:** one `GET /api/public/home/`.
- **Login:** `POST /api/auth/login/`, keep `access` in memory, keep `refresh` in storage, refresh on `401`.
- **Edit and publish a section:** `GET` the section, `PATCH` with `expected_revision`, optionally open the preview, then `POST .../publish/` (admin only). Disable the publish button when `meta.publishable` is `false`.
- **Invite a member:** admin calls `invite`. The member opens the emailed link and your `/reset-password` page posts to `password-reset/confirm/`.
