# Software Requirements Specification (SRS)
## Company Portfolio & Team Platform

| Document information | Details |
|---|---|
| Project | Company Portfolio & Team Platform |
| Document type | Software Requirements Specification |
| Version | 1.1 |
| Status | Planning |
| Team size | 4 developers |
| Reference | [Tilla Health](https://www.tillahealth.com/en-US/home) — design inspiration only |

## 1. Project Overview

The project is a company portfolio website with a private admin dashboard. The public website will present the team's identity, capabilities, services, projects, products, and members to potential clients and visitors. It will take inspiration from the professional corporate presentation and section-based layout of the Tilla Health reference website while using original branding, content, and visual assets.

The public website will include a dedicated **Our Team / Group** section and an **AI company chatbot**. The admin dashboard will let authorized team members maintain their profiles and manage public website content without editing source code.

## 2. Project Objectives

1. Establish a professional online presence for the team.
2. Showcase the team's services, products, projects, skills, and capabilities.
3. Introduce team members and their professional profiles.
4. Help visitors find information through an AI chatbot.
5. Let members maintain their own profiles.
6. Let authorized users manage public website content through the dashboard.

## 3. System Areas

- **Public website:** Open to visitors; no account is required to browse or use the chatbot.
- **Admin dashboard:** Private area accessible only to authenticated and authorized team members.

---

# PART A — PUBLIC WEBSITE

## 4. Public Website Requirements

### 4.1 Design Direction and Navigation

Use the Tilla Health website as a reference for professional corporate presentation, visual hierarchy, navigation, and landing-page sections. Do not copy its branding, proprietary content, or visual assets. Use the team's own name, logo, brand identity, text, and imagery.

Suggested public navigation:
- Home
- About Us
- Services
- Projects & Products
- Our Team
- Contact

The exact labels and page arrangement can be refined during UI/UX design.

### 4.2 Home / Landing Page

**Purpose:** Introduce the team and communicate its value.

**Requirements:**
- Header with team logo/name and navigation.
- Hero section with headline, short introduction, and call-to-action.
- Overview of the team's capabilities.
- Services preview.
- Featured projects/products.
- Preview of the Our Team section.
- Contact or project-inquiry call-to-action.
- Footer with relevant links and contact/social information.

### 4.3 About Us

- Team background and introduction.
- Mission and vision.
- Values and working approach.
- Overview of technical capabilities.

### 4.4 Services

- Display each service with a title and description.
- Optionally include relevant technologies or areas of expertise.
- Let visitors contact the team about a service.
- Publish only services the team is prepared to provide.

Possible services include web application development, backend/API development, mobile application development, AI integration, and UI/UX design.

### 4.5 Projects & Products

- Display project/product name, description, and image.
- Show technologies used.
- Indicate status where appropriate (e.g., Completed or In Progress).
- Provide live-demo and source-code links when available.
- Allow visitors to open a project/product detail view.

### 4.6 Our Team / Group

**Purpose:** Introduce the people behind the team.

- Display team members in a dedicated group section.
- Show each member's name, photo, professional title, and short introduction.
- Link each member card to their individual profile.
- Show relevant skills, projects/contributions, and professional social links on the profile.
- Use profile information maintained through the admin dashboard.

### 4.7 Contact

- Display approved contact details and social links.
- Provide a contact or inquiry method if included in the first release.
- Validate submitted form data and show clear success/error feedback.

### 4.8 AI Company Chatbot

**Purpose:** Help visitors understand the team and find relevant public information.

- Provide a visible chatbot entry point, such as a floating chat button.
- Answer questions about the team, members, skills, services, projects, and technologies.
- Use approved and current company information.
- Provide contact guidance for visitors interested in working with the team.
- Do not invent member skills, project details, services, prices, or company claims.
- Gracefully handle questions outside the available company information.

**Initial recommendation:** The chatbot developer may select an LLM provider/API, such as OpenAI or Google Gemini. Start with curated company information and FAQs. Consider Retrieval-Augmented Generation (RAG) if the knowledge base grows. The provider, model, and implementation approach will be decided by the chatbot developer.

---

# PART B — ADMIN DASHBOARD

## 5. Admin Dashboard Structure

The admin dashboard is private and will use exactly this agreed sidebar structure:

1. **Overview**
2. **My Profile**
3. **Team Members**
4. **Landing Page Management**
5. **Projects & Products**
6. **Settings**

## 6. Sidebar Functional Requirements

### 6.1 Overview

**Purpose:** Provide a quick summary of the website and team content.

- Show total team members.
- Show total projects/products.
- Summarize published and draft content.
- Show recently updated profiles and projects.
- Provide shortcuts to common management actions.

### 6.2 My Profile

**Purpose:** Let the authenticated member maintain their own professional profile.

- View and update name and profile photo.
- Add or edit professional title (e.g., Backend Developer).
- Write or update biography.
- Add, edit, and remove technical skills and technologies.
- Add and update GitHub, LinkedIn, portfolio, and other professional links.
- Associate projects and contributions with the profile.
- Preview how the profile appears publicly.

**Permission:** A member can edit their own profile. An authorized administrator may assist with or correct another member's profile.

### 6.3 Team Members

**Purpose:** View and manage the team's member directory.

- Display all team members in a searchable list.
- Open and view an individual member's profile.
- View each member's skills, title, projects/contributions, and social links.
- Allow authorized users to add/invite members or deactivate access.
- Display profile information maintained by each member through My Profile.

**Permission:** The directory is primarily for viewing. Editing another person's professional details is restricted to an authorized administrator.

### 6.4 Landing Page Management

**Purpose:** Manage public website content without changing frontend source code.

- Edit hero headline, description, and call-to-action.
- Manage About Us content.
- Manage services and descriptions.
- Select and manage featured projects/products.
- Manage the Our Team section introduction and display order.
- Update contact details, social links, and footer content.
- Upload, replace, and remove approved images.
- Save content as draft and publish it.
- Preview changes before publishing.

**Permission recommendation:** Allow authorized members to prepare edits, but restrict publishing to an administrator or designated approver. This workflow can be simplified for the first release if necessary.

### 6.5 Projects & Products

**Purpose:** Manage projects and products displayed on the public website.

- Create, view, edit, and archive entries.
- Add title, description, images, and technologies used.
- Set status (e.g., In Progress or Completed).
- Add live-demo and GitHub/source-code links.
- Choose whether an item is publicly visible.
- Mark selected items as featured on the landing page.
- Preview project/product details before publishing.

### 6.6 Settings

**Purpose:** Manage account and basic platform configuration.

- View and update account settings.
- Change password or use the supported password-reset process.
- Manage basic account preferences.
- Manage team accounts and access if the user has administrator permission.
- Configure basic website settings such as team name, logo, and default contact/social information, where permitted.

Sensitive settings and account-management actions must be restricted by role.

---

# PART C — ACCESS CONTROL AND SYSTEM RULES

## 7. Authentication and Authorization

- Public visitors can browse public pages and use the chatbot without signing in.
- Admin users must authenticate before accessing the dashboard.
- Each member can manage their own profile.
- Only authorized users can manage shared website content.
- Only authorized users can publish content or manage other accounts.
- Private admin data and unpublished content must not be exposed through public pages or APIs.

The four current team members will be the primary dashboard users. The system should allow additional members to be added later.

## 8. Content and Data Consistency

- Public team profiles use approved profile data maintained in the admin dashboard.
- Public project/product pages use entries managed through Projects & Products.
- Landing-page sections use content managed through Landing Page Management.
- The chatbot uses approved public company information and must not expose private admin data.
- Draft or unpublished content must not appear publicly.

---

# PART D — TECHNOLOGY AND DEPLOYMENT

## 9. Proposed Technology Stack

| Component | Proposed technology |
|---|---|
| Frontend | React / Next.js |
| Styling | Tailwind CSS |
| UI components | shadcn/ui |
| Animations | Framer Motion |
| Backend | Python / Django |
| API | Django REST Framework |
| Database | PostgreSQL |
| AI chatbot | LLM API selected by chatbot developer |
| Version control | Git and GitHub |
| Frontend deployment | Vercel |
| Backend deployment | Render |
| Future cloud option | AWS or Microsoft Azure |

**Framework decision:** The team should confirm whether to use Next.js or React with Vite before development. Select one frontend framework rather than treating them as interchangeable options.

## 10. Deployment Plan

**Initial deployment:**
- Deploy the frontend through Vercel.
- Deploy the Django backend through Render.
- Use a managed PostgreSQL database.
- Configure environment variables and secrets securely.
- Configure domains, API URLs, and allowed origins.

**Future:** Consider AWS or Azure when scale or infrastructure requirements justify the move.

---

# PART E — TEAM RESPONSIBILITIES

## 11. Development Team

| Member | Responsibility |
|---|---|
| Fira | AI chatbot development |
| Wonde | Frontend development |
| Zikra | Frontend development |
| Jho | Backend development |

### Fira — AI Chatbot
- Select and evaluate the AI provider/model.
- Define supported questions and chatbot behavior.
- Prepare the company knowledge source.
- Implement AI integration.
- Coordinate API and frontend integration.

### Wonde and Zikra — Frontend
- Implement the public website and responsive layouts.
- Build the admin dashboard and its six sidebar sections.
- Develop team directory, member profile, and project/product views.
- Integrate frontend pages with backend APIs.
- Implement the chatbot interface in coordination with Fira.

### Jho — Backend
- Design the database and backend structure.
- Implement authentication and authorization.
- Develop profile and team-member APIs.
- Develop landing-page content management APIs.
- Develop projects/products APIs.
- Support chatbot integration and deployment.

Responsibilities may be adjusted by agreement as development progresses.

---

# PART F — QUALITY REQUIREMENTS AND DELIVERY

## 12. Non-Functional Requirements

- **Responsive:** Public pages and admin dashboard work on desktop, tablet, and mobile.
- **Security:** Protect credentials, private data, and admin endpoints.
- **Performance:** Optimize page loading, images, and API responses.
- **Maintainability:** Keep code modular, readable, and documented.
- **Scalability:** Allow additional team members and content types later.
- **Usability:** Keep navigation and content-management workflows understandable.
- **Reliability:** Validate inputs and handle errors consistently.
- **Accessibility:** Use readable contrast, semantic structure, keyboard-friendly controls, and accessible form labels.

## 13. Initial Project Deliverables

1. Responsive public company portfolio website.
2. About Us, Services, Projects & Products, Our Team, and Contact sections.
3. Individual public team-member profiles.
4. AI company chatbot.
5. Protected Team Admin Dashboard with the six agreed sidebar sections.
6. Profile management.
7. Landing-page content management.
8. Projects & Products management.
9. Deployed frontend, backend, and database.
10. Source code maintained in GitHub.

## 14. Acceptance Criteria

The initial release is considered complete when:

- Visitors can browse the public website on desktop and mobile.
- Visitors can view the team's services, projects/products, and members.
- Visitors can open individual member profiles.
- The chatbot answers supported questions using approved team information.
- Team members can sign in to the admin dashboard.
- Members can update their own profiles and see approved updates reflected publicly.
- Authorized users can manage landing-page content.
- Authorized users can create and update projects/products and control public visibility.
- The six agreed admin sidebar sections are accessible according to permissions.
- Unpublished and private information is not exposed publicly.
- The application is deployed and usable online.

## 15. Future Scope

The following are outside the initial release unless the team explicitly adds them to the scope:

- Full project and task management.
- Sprint and milestone management.
- GitHub contribution analytics.
- Team performance analytics.
- Weekly learning journals.
- Meeting management.
- Client inquiry pipeline.
- Blog or knowledge-sharing system.
- Advanced chatbot RAG and analytics.

---

## Project Guiding Principle

**We don't just build software; we build our skills, support each other, and grow together as a team.**
