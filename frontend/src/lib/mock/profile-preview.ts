import { PREVIEW_TEAM_MEMBERS } from "@/lib/mock/overview-preview";
import type { TeamMember, WeeklyJournal } from "@/types/admin-models";

// Clearly labeled temporary preview data aligned with SRS v1.2 Section 8.1.
// Used ONLY when the live Django REST API is unreachable and the user activates preview mode.
export const PREVIEW_MY_PROFILE: TeamMember = {
  ...PREVIEW_TEAM_MEMBERS[0],
};

export const PREVIEW_WEEKLY_JOURNALS: WeeklyJournal[] = [
  {
    id: 901,
    user_id: PREVIEW_MY_PROFILE.id,
    title: "Week 10 — Dashboard Shell & Overview Calendar",
    week_range: "Dec 01 – Dec 07, 2026",
    activities_completed:
      "Built the Admin Dashboard layout shell, responsive sidebar drawer, dynamic project statistics cards, and the monthly Team Calendar with create/edit/delete workflows.",
    accomplishments:
      "Completed TypeScript models aligned 1-to-1 with SRS v1.2 Section 8.1 and verified zero TypeScript/build errors across all admin routes.",
    challenges:
      "Handling Next.js 16 Cache Components prerender rules around client-side current date evaluation in the calendar grid.",
    lessons_learned:
      "Wrapping client-rendered dynamic workspaces in Suspense and deriving pure date matrices keeps builds fast and deterministic.",
    next_week_plans:
      "Finalize Team Members directory, Personal Profile editor, and Private Weekly Journal workspace, then sync API serializers with Jho.",
    created_at: "2026-12-07T16:30:00Z",
    updated_at: "2026-12-07T17:10:00Z",
  },
  {
    id: 902,
    user_id: PREVIEW_MY_PROFILE.id,
    title: "Week 09 — SRS Alignment & Frontend Architecture",
    week_range: "Nov 24 – Nov 30, 2026",
    activities_completed:
      "Reviewed SRS v1.2 data contracts with Wonde, Jho, and Fira; bootstrapped Next.js App Router, Tailwind CSS v4, shadcn/ui, Framer Motion, and Axios.",
    accomplishments:
      "Established zero-conflict folder ownership and Tilla Health–inspired corporate UI tokens.",
    challenges:
      "Coordinating Base UI component prop differences (render vs asChild) in shadcn v4 primitives.",
    lessons_learned:
      "Reading generated UI primitives upfront prevents type mismatches and speeds up form and dialog composition.",
    next_week_plans:
      "Implement the persistent admin layout shell and Overview statistics module.",
    created_at: "2026-11-30T15:00:00Z",
    updated_at: "2026-11-30T15:00:00Z",
  },
];
