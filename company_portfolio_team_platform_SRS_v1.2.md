# Software Requirements Specification (SRS)
## Company Portfolio & Team Platform

| Document Information | Details |
| :--- | :--- |
| **Project** | Company Portfolio & Team Platform |
| **Document Type** | Software Requirements Specification |
| **Version** | 1.2 (Aligned Public Frontend, Zikra's Admin Plan, Django API Contract & AI Chatbot) |
| **Status** | Approved for v1.0 Implementation |
| **Team Size** | 4 Developers (Fira, Wonde, Zikra, Jho) |
| **Design Reference** | [Tilla Health](https://www.google.com/search?q=https%3A%2F%2Fwww.tillahealth.com%2Fen-US%2Fhome) — layout & corporate presentation inspiration only |

### Revision Summary (v1.1 → v1.2)
- **Locked Frontend Stack:** Standardized on **Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui + Framer Motion** for the shared frontend repository.
- **Aligned Admin Dashboard Scope:** Synced Part B with the finalized Admin Dashboard structure (`Overview` with Team Calendar, `Team Members`, `My Profile` with private `Weekly Journal`, `Update Landing Page`, and `Settings`), moving `Weekly Journal` and `Calendar` out of Future Scope into v1.0 backend APIs.
- **Clarified v1.0 Landing Page CMS Scope:** `Update Landing Page` manages **Projects & Products** (Add, Edit, Delete, Publish/Unpublish) dynamically via the shared backend in v1.0; Hero, About Us, and Services copy are managed as structured frontend config in v1.0 and can be moved to CMS APIs in a later iteration.
- **Added Shared API Data Contracts (Section 8.1):** Defined exact JSON field names for `Project`, `TeamMember`, `CalendarEvent`, `WeeklyJournal`, and `Chatbot` so Wonde, Zikra, Jho, and Fira stay 100% synchronized.

---

## 1. Project Overview

The project is a company portfolio website with a private admin dashboard. The public website presents the team's identity, capabilities, services, projects, products, and members to potential clients and visitors. It takes inspiration from the professional corporate presentation and section-based layout of the Tilla Health reference website while using original branding, content, and visual assets.

The public website includes a dedicated **Our Team / Group** section and an **AI company chatbot**. The private admin dashboard allows authorized team members to monitor projects, view team profiles, track team calendar events, maintain private weekly journals, and manage projects published to the public landing page without editing source code.

## 2. Project Objectives

1. Establish a professional online presence for the team.
2. Showcase the team's services, products, projects, skills, and capabilities.
3. Introduce team members and their individual professional profiles.
4. Help visitors find approved company information through an AI chatbot.
5. Let members maintain their own profiles and private weekly journals.
6. Let authorized admins manage published projects and monitor team progress through a unified dashboard.

## 3. System Areas

- **Public Website (`/`):** Open to visitors; no account is required to browse or use the chatbot.
- **Admin Dashboard (`/admin`):** Private area accessible only to authenticated and authorized team members via `/login`.

---

# PART A — PUBLIC WEBSITE (Owned by Wonde)

## 4. Public Website Requirements

### 4.1 Design Direction and Navigation

Use the Tilla Health website as a reference for professional corporate presentation, visual hierarchy, navigation, and section-based layout. Keep visual styling modern, clean, and restrained (consistent with the Admin Dashboard—avoid excessive gradients, clutter, or unnecessary animations). Do not copy Tilla Health's branding, proprietary content, or visual assets.

Public navigation:
- Home
- About Us
- Services
- Projects & Products
- Our Team
- Contact
- *(Subtle `Admin / Team Portal` link in the utility header or footer routing to `/login`)*

### 4.2 Home / Landing Page

**Purpose:** Introduce the team and communicate its value clearly.

- Header with team logo/name and responsive navigation.
- Hero section with headline, short introduction, and call-to-action.
- Overview of the team's capabilities.
- Services preview.
- Featured & published projects/products (synced dynamically from the shared backend).
- Preview of the Our Team section (synced dynamically from member profiles).
- Contact or project-inquiry call-to-action.
- Footer with navigation links, contact details, and social links.

### 4.3 About Us

- Team background and introduction.
- Mission and vision.
- Values and working approach.
- Overview of technical capabilities.

### 4.4 Services

- Display each service with a title, description, and relevant technologies.
- Let visitors contact the team about a specific service.
- Publish only services the team is prepared to provide (e.g., web application development, backend/API development, mobile application development, AI integration, UI/UX design).

### 4.5 Projects & Products

- Display project/product title, thumbnail/cover image, short description, detailed description, category, and technologies used.
- Indicate status (`Completed` or `Ongoing`) and start/completion dates when available.
- Provide `live_demo_url` and `github_url` links when available.
- Allow visitors to open a dedicated project/product detail view (`/projects/[slug]`).
- **Source of Truth:** Renders only entries where `is_published = true` managed through the Admin Dashboard's **Update Landing Page** section.

### 4.6 Our Team / Group

- Display team members in a dedicated group section with photo, full name, role, and short introduction.
- Link each member card to their individual public profile (`/team/[slug]`).
- Show technical skills, tools, areas of expertise, projects/contributions, achievements, and professional social links maintained through the Admin Dashboard.

### 4.7 Contact

- Display approved contact details and social links.
- Provide a validated contact/inquiry form with clear success and error feedback.

### 4.8 AI Company Chatbot (API by Fira, UI Widget by Wonde)

- Provide a visible floating chat button on public pages opening a clean chat drawer.
- Answer visitor questions about the team, members, skills, services, projects, and technologies using approved, current company information.
- Provide contact guidance for prospective clients.
- Never invent member skills, project details, services, prices, or company claims; gracefully handle out-of-scope questions.
- **Implementation:** Fira selects the LLM provider/API (e.g., Google Gemini or OpenAI), starts with curated company knowledge/FAQs, and exposes the chat endpoint to Wonde's frontend widget.

---

# PART B — ADMIN DASHBOARD (Owned by Zikra)

## 5. Admin Dashboard Structure

The private admin dashboard uses a consistent, responsive sidebar (collapsible drawer on mobile) containing:

1. **Overview** *(Project Statistics, Recent/Ongoing Projects, Interactive Team Calendar)*
2. **Team Members** *(Searchable Team Directory & Individual Member Detail Views)*
3. **My Profile** *(Personal Profile Editor & Private Persistent Weekly Journal)*
4. **Update Landing Page** *(Manage Published Projects & Products Synced to Public Site)*
5. **Settings** *(Account Preferences, Password Management & Basic Admin Access Controls)*

Sidebar chrome includes team logo, navigation icons/labels, active state indicator, logged-in admin profile summary, and Logout button.

## 6. Sidebar Functional Requirements

### 6.1 Overview

- **Dynamic Project Statistics Cards:** Total Projects, Completed Projects, and Ongoing Projects (calculated dynamically from backend project data).
- **Recent & Ongoing Projects List:** Displays project title, short description, status (`Completed` / `Ongoing`), start/expected completion dates, involved team members, and progress indicator with navigation to details.
- **Interactive Team Calendar:** Monthly calendar view with prev/next month navigation, current date highlight, visually distinguishable event types (project deadlines, team events, milestones), click-to-view event details, and event create/edit controls backed by persistent storage.

### 6.2 Team Members

- Searchable and filterable list/grid of all team members (photo, full name, role, short bio, main responsibility).
- Clicking any member opens a structured **Member Detail View**: Personal Info, Professional Info (role, responsibilities, skills, tools, expertise), Contributions & Activities (projects worked on, project responsibilities, achievements), and Social/Professional Links (GitHub, LinkedIn, Portfolio).
- Viewing is open to authenticated team members; editing another member's details is restricted to authorized administrators.

### 6.3 My Profile

- **Personal Profile Section:** Displays logged-in member's profile photo, full name, email, role, bio, skills, tools, and professional links, with an **Edit Profile** workflow separating editable profile fields from locked account fields.
- **Private Weekly Journal Section:** Dedicated writing workspace where each authenticated member creates, reads, edits, searches/filters, and deletes (with confirmation) persistent weekly journal entries containing: title/week identifier, week date range, created date, main activities completed, progress & accomplishments, challenges encountered, lessons learned, and next week's plans.
- **Strict Privacy Rule:** Weekly journal entries belong strictly to the authenticated author (`user_id = request.user.id`); members cannot view or edit another member's private journals.

### 6.4 Update Landing Page (Shared Projects Source of Truth)

- Displays all projects in the system with status and visibility (`Published` vs. `Unpublished`).
- **Full CRUD + Visibility Controls:** Add New Project (validated form/modal), Edit Existing Project (title, descriptions, image upload/replace, technologies, category, status, dates, GitHub/live demo links), Delete Project (with confirmation dialog), and toggle `is_published` / `is_featured`.
- **Single Source of Truth:** Adding, editing, publishing, unpublishing, or deleting a project updates the shared PostgreSQL database so the Public Website reflects changes immediately.
- **v1.0 Scope Note:** In v1.0, Hero, About Us, and Services text live in structured frontend config (`src/config/site.ts`) so the team ships faster; dynamic CMS editors for Hero/About/Services can be added in v1.1+.

### 6.5 Settings

- Account settings, password change/reset, basic preferences, and role-restricted team account management.

---

# PART C — ACCESS CONTROL & SHARED API DATA CONTRACTS

## 7. Authentication and Authorization

- Public visitors browse public pages and use the chatbot without signing in.
- Admin dashboard routes (`/admin/*`) and private APIs require authentication (JWT or HttpOnly session cookies via Django REST Framework).
- Each authenticated member can edit their own profile and own private weekly journals.
- Only authorized administrators can publish/delete shared landing-page projects or manage other accounts.
- Unpublished projects (`is_published = false`), private weekly journals, and calendar events must **never** be exposed via public pages or public API endpoints.

## 8. Shared API Data Contracts (Wonde, Zikra, Jho & Fira)

All frontend and backend developers must use these exact field names to guarantee 1-to-1 synchronization between Zikra's Admin Dashboard, Jho's Django REST Framework backend, Fira's AI Chatbot, and Wonde's Public Website.

### 8.1 Core JSON Models

| Model | Shared JSON Fields | Visibility |
| :--- | :--- | :--- |
| **`Project`** | `id`, `slug`, `title`, `thumbnail_url`, `short_description`, `detailed_description`, `technologies` (`string[]`), `category`, `status` (`"Completed" \| "Ongoing"`), `progress` (`0–100`), `start_date`, `completion_date`, `github_url`, `live_demo_url`, `is_published` (`boolean`), `is_featured` (`boolean`), `team_members` (`member_id[]`) | Public (`is_published = true`) + Admin (All) |
| **`TeamMember`** | `id`, `slug`, `full_name`, `email`, `avatar_url`, `role`, `short_bio`, `responsibilities`, `skills` (`string[]`), `tools` (`string[]`), `expertise` (`string[]`), `projects_worked_on` (`project_id[]`), `achievements` (`string[]`), `github_url`, `linkedin_url`, `portfolio_url`, `is_active` (`boolean`) | Public (excluding private account fields) + Admin |
| **`CalendarEvent`** | `id`, `title`, `description`, `event_type` (`"deadline" \| "event" \| "milestone"`), `event_date`, `project_id` (optional), `created_by` | Private Admin Only |
| **`WeeklyJournal`** | `id`, `user_id`, `title`, `week_range`, `activities_completed`, `accomplishments`, `challenges`, `lessons_learned`, `next_week_plans`, `created_at`, `updated_at` | Private Owner Only (`user_id = auth user`) |

### 8.2 Core REST Endpoints

| Endpoint | Method | Access | Consumer |
| :--- | :--- | :--- | :--- |
| `/api/public/projects/` & `/api/public/projects/<slug>/` | `GET` | Public | Wonde (Public Site) |
| `/api/public/team/` & `/api/public/team/<slug>/` | `GET` | Public | Wonde (Public Site) |
| `/api/public/contact/` | `POST` | Public | Wonde (Contact Form) |
| `/api/chat/` | `POST` | Public | Wonde (UI) ↔ Fira (AI Service) |
| `/api/auth/login/`, `/api/auth/logout/`, `/api/auth/me/` | `POST` / `GET` | Auth | Zikra (Admin Login & Session) |
| `/api/admin/projects/` & `/api/admin/projects/<id>/` | `GET/POST/PATCH/DELETE` | Admin | Zikra (`Update Landing Page` & `Overview`) |
| `/api/admin/team/` & `/api/admin/profile/` | `GET/PATCH` | Admin | Zikra (`Team` & `My Profile`) |
| `/api/admin/journals/` & `/api/admin/journals/<id>/` | `GET/POST/PATCH/DELETE` | Owner Auth | Zikra (`My Profile` Weekly Journal) |
| `/api/admin/calendar/` & `/api/admin/calendar/<id>/` | `GET/POST/PATCH/DELETE` | Admin | Zikra (`Overview` Calendar) |

---

# PART D — TECHNOLOGY, REPO SPLIT & DEPLOYMENT

## 9. Confirmed Technology Stack

| Component | Confirmed Technology |
| :--- | :--- |
| **Frontend Framework** | **Next.js (App Router) + TypeScript** *(Locked)* |
| **Styling & UI** | Tailwind CSS + shadcn/ui + Framer Motion |
| **Backend & API** | Python / Django + Django REST Framework (DRF) |
| **Database** | PostgreSQL |
| **AI Chatbot** | LLM API selected by Fira (Google Gemini / OpenAI) |
| **Version Control** | Git & GitHub (`main` = production, `dev` = integration, `feat/<name>-...` branches) |
| **Frontend Hosting** | Vercel |
| **Backend Hosting** | Render *(initial)* — AWS / Azure *(future cloud option)* |

### Frontend Repository Split (Zero-Conflict Folder Ownership)
- **Shared Foundation (Day 1 setup together):** `src/styles/globals.css`, `src/components/ui/` (shadcn/ui), `src/types/models.ts`, `src/lib/api-client.ts`.
- **Wonde's Zone:** `src/app/(public)/**`, `src/components/public/**`, `src/components/chatbot/**`, `src/config/site.ts`.
- **Zikra's Zone:** `src/app/(auth)/login/**`, `src/app/admin/**`, `src/components/admin/**`.

## 10. Deployment Plan

- Deploy the Next.js frontend to **Vercel**.
- Deploy the Django DRF backend to **Render** with a managed **PostgreSQL** database (with AWS RDS/S3/ECS as the future scale path).
- Configure CORS allowed origins (`localhost:3000` + Vercel domains), environment variables, and secure media storage.

---

# PART E — TEAM RESPONSIBILITIES

## 11. Development Team

| Member | Responsibility |
| :--- | :--- |
| **Fira** | AI chatbot provider selection, curated company knowledge base, `/api/chat/` endpoint, and integration coordination with Wonde. |
| **Wonde** | Public website (`Home`, `About Us`, `Services`, `Projects & Products`, `Our Team`, `Contact`), responsive layouts, floating AI chatbot UI, and public API integration. |
| **Zikra** | Protected Admin Dashboard (`/login`, `Overview` + Calendar, `Team Members`, `My Profile` + Private Weekly Journal, `Update Landing Page`, `Settings`) and admin API integration. |
| **Jho** | PostgreSQL schema, Django DRF authentication & authorization, public & admin REST APIs (including Projects, Team Profiles, Calendar Events, and Private Weekly Journals), and backend deployment. |

---

# PART F — QUALITY REQUIREMENTS, DELIVERY & FUTURE SCOPE

## 12. Non-Functional Requirements

- **Responsive:** All public pages and admin screens work cleanly on desktop, laptop, tablet, and mobile.
- **Security:** Protect credentials, private journals, calendar events, and admin endpoints; validate all inputs server-side.
- **Performance & Accessibility:** Optimized images and API calls, readable contrast, semantic HTML, and keyboard-accessible navigation/forms.
- **Reliability:** Proper loading states, empty states, form validation, and clear success/error notifications.

## 13. Acceptance Criteria (v1.0 Release)

- Visitors browse the public website on desktop and mobile, view services, published projects/products, and individual team member profiles, and use the AI chatbot.
- Team members sign in to `/admin`, view dynamic project stats and the team calendar on `Overview`, browse `Team Members`, update their own profile, and create/edit/delete persistent private weekly journals in `My Profile`.
- Authorized admins add, edit, publish, unpublish, and delete projects in `Update Landing Page`, and changes appear immediately on the public website.
- Unpublished projects, private weekly journals, and admin data are never exposed publicly.
- Frontend, backend, database, and chatbot are deployed and usable online.

## 14. Future Scope (v2.0+)

Deferred until after v1.0 launches:
- Dynamic Admin CMS editors for Hero, About Us, and Services text (with Version History & Realtime Presence).
- GitHub PR & `deployment_status` webhook automation and bootcamp-style contribution heatmaps.
- Verifiable developer achievement badge boards and team performance analytics.
- Full client inquiry CRM pipeline, blog/knowledge-sharing system, and advanced chatbot RAG.

---

## Project Guiding Principle

**We don't just build software; we build our skills, support each other, and grow together as a team.**
