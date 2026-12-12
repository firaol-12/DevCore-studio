# Company Portfolio & Team Platform: Frontend

This is the Next.js (App Router) frontend for the Company Portfolio & Team Platform. It contains the public website and the floating chatbot UI (Wonde) and the admin dashboard (Zikra). The backend is Django REST Framework (Jho). The chat API is built by Fira. The full spec is `company_portfolio_team_platform_SRS_v1.2.md` in the repo root.

## Stack

| Tool | Version |
| :--- | :--- |
| Next.js (App Router) | 16.5.1 |
| React / React DOM | 19.3.1 |
| TypeScript | ^5 |
| Tailwind CSS | 4.3.3 (v4) |
| shadcn/ui | `shadcn` ^4.24.1 CLI, Radix UI ^1.8.4 |
| Framer Motion | ^15.0.2 |
| Zod | ^4.6.7 |
| lucide-react | ^1.90.0 |

## Local development

Prerequisite: Node.js. Current development uses Node 22.

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev            # http://localhost:3000
```

Other commands:

```bash
npm run lint           # ESLint
npx tsc --noEmit       # type check
npm run build          # production build
npm run start          # serve the production build
```

## Environment variables

| Variable | Default | Meaning |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:8000` | Backend base URL. Trailing slashes are removed. |
| `NEXT_PUBLIC_USE_MOCK_DATA` | `true` in `.env.example` | `"true"` uses mock data from `src/lib/mock-data.ts`. Any other value (or unset) calls the live API. |

Both start with `NEXT_PUBLIC_`, so Next.js inlines them into the bundle at build time.

- Changing them requires a rebuild or redeploy.
- Never put secrets in them. Anyone can read them in the browser.

## Switching from mock mode to the live backend

In `.env.local` (or in Vercel):

```
NEXT_PUBLIC_USE_MOCK_DATA=false
NEXT_PUBLIC_API_BASE_URL=https://<jho-backend>.onrender.com
```

In mock mode, the contact form returns a fake success after 500 ms. The chatbot returns canned replies after 600 ms, built from `src/config/site.ts` and the mock data. No network calls are made.

All calls go through `src/lib/api-client.ts`. Requests time out after 10 seconds. Errors are thrown as `ApiError` with a status (`0` = network error, `408` = timeout).

### Endpoints the frontend calls (SRS 8.2)

| Endpoint | Method | Returns / sends |
| :--- | :--- | :--- |
| `/api/public/projects/` | GET | `Project[]` |
| `/api/public/projects/<slug>/` | GET | `Project`. A 404 shows the not-found page. |
| `/api/public/team/` | GET | `TeamMember[]` |
| `/api/public/team/<slug>/` | GET | `TeamMember`. A 404 shows the not-found page. |
| `/api/public/contact/` | POST | Sends `ContactPayload`, returns `ContactResponse` |
| `/api/chat/` | POST | Sends `ChatRequest`, returns `ChatResponse` |

Shapes (full types in `src/types/models.ts`):

- `ContactPayload`: `{ name, email, message, company?, service? }`
- `ContactResponse`: `{ success: boolean, message: string, id? }`
- `ChatRequest`: `{ message, history?: [{ role: "user" | "assistant", content }] }`
- `ChatResponse`: `{ reply, sources? }` where `sources` is a list of strings (the mock uses site paths such as `/services`)
- On errors the client reads the message from `detail`, `message` or `error` in the JSON body.

### What the backend must provide

- **CORS:** allow `http://localhost:3000` and the Vercel domains (production and preview).
- **Public data:** the public endpoints must return only `is_published` projects and `is_active` team members, and must not include member `email`. The frontend also filters on `is_published` / `is_active` and removes `email`, as a second line of defense.
- **Images:** image URLs must come from a host allowed in `next.config.ts` (`images.remotePatterns`), or the host must be added there:
  - `https://**.onrender.com`
  - `https://**.amazonaws.com`
  - `https://res.cloudinary.com`
  - `https://avatars.githubusercontent.com`
  - `https://raw.githubusercontent.com`
  - `http://localhost:8000` (local Django media, development only)

Note: `partialPrefetching` is set to `false` in `next.config.ts`. With it on, unknown dynamic slugs (for example `/projects/does-not-exist`) did not return a real HTTP 404 on the first request. Leave it off.

## Folder structure and ownership

```
src/
  app/
    layout.tsx, globals.css       root layout and global styles
    (public)/                     public pages: /, about, services, projects, team, contact
    (auth)/login/                 login (Zikra)
    admin/                        admin dashboard (Zikra)
  components/
    ui/                           shadcn/ui primitives
    public/                       public site components (grouped by page)
    chatbot/                      chatbot UI
    admin/                        admin components
  config/site.ts                  static site content
  lib/                            api-client.ts, mock-data.ts, utils.ts
  types/models.ts                 shared types
```

| Owner | Paths |
| :--- | :--- |
| Shared foundation (change by agreement) | `src/app/layout.tsx`, `src/app/globals.css`, `src/components/ui/`, `src/types/models.ts`, `src/lib/api-client.ts`, `src/lib/utils.ts`, `src/lib/mock-data.ts`, `next.config.ts` |
| Wonde | `src/app/(public)/**`, `src/components/public/**`, `src/components/chatbot/**`, `src/config/site.ts`, `src/app/not-found.tsx` |
| Zikra | `src/app/(auth)/login/**`, `src/app/admin/**`, `src/components/admin/**` |

Notes:

- The chatbot widget is mounted in `src/app/(public)/layout.tsx`, so it appears on all public pages but not on `/login` or `/admin`.
- The SRS lists `globals.css` under `src/styles/`. It lives at `src/app/globals.css`.

## Editing content

- Edit `src/config/site.ts` for: brand name, tagline, contact email, location and social links (`SITE_INFO`), the nav (`PUBLIC_NAV_ITEMS`), hero copy (`HERO_CONTENT`), about copy (`ABOUT_CONTENT`) and the services list (`SERVICES_LIST`). The brand name, email and social links are placeholders today.
- Projects and team members are not stored in the frontend. They come from the backend and are managed in Admin Dashboard → Update Landing Page. `src/lib/mock-data.ts` is only used in mock mode.

## Deploying to Vercel

| Setting | Value |
| :--- | :--- |
| Root Directory | `frontend` |
| Framework Preset | Next.js |
| Install Command | `npm install` |
| Build Command | `npm run build` |
| Node.js Version | 22.x |
| Environment Variables | `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_USE_MOCK_DATA=false`, for both Production and Preview |

- Redeploy after changing any environment variable. The values are inlined at build time.
- Add the Vercel domain(s) to the backend CORS allowed origins (ask Jho).

## Git workflow (SRS 9)

- `main` is production. `dev` is the integration branch.
- Work on `feat/<name>-...` branches and open pull requests into `dev`.
- Stay inside your own folders (see the ownership table). Ask before changing shared foundation files.

Before opening a PR, run these from `frontend/` and fix any errors:

- [ ] `npm run lint`
- [ ] `npx tsc --noEmit`
- [ ] `npm run build`
