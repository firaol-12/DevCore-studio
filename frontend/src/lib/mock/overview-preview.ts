import type { CalendarEvent, Project, TeamMember } from "@/types/admin-models";

// Clearly labeled temporary preview data aligned 1-to-1 with SRS v1.2 Section 8.1.
// Used ONLY when the live Django REST API is unreachable and the user opts into preview mode.
export const PREVIEW_TEAM_MEMBERS: TeamMember[] = [
  {
    id: 1,
    slug: "zikra",
    full_name: "Zikra Ahmed",
    email: "zikra@companyportal.dev",
    avatar_url: null,
    role: "Frontend & Admin UI Lead",
    short_bio: "Leads the Admin Dashboard architecture and design system.",
    responsibilities: "Admin Dashboard modules, UI/UX, and API integration.",
    skills: ["Next.js", "TypeScript", "Tailwind CSS", "shadcn/ui"],
    tools: ["VS Code", "Figma", "GitHub"],
    expertise: ["Design Systems", "Frontend Architecture"],
    projects_worked_on: [101, 102],
    achievements: ["Standardized dashboard shell and SRS API integration"],
    github_url: "https://github.com/example/zikra",
    linkedin_url: "https://linkedin.com/in/example-zikra",
    portfolio_url: null,
    is_active: true,
  },
  {
    id: 2,
    slug: "wonde",
    full_name: "Wonde Tadesse",
    email: "wonde@companyportal.dev",
    avatar_url: null,
    role: "Public Web & Experience Lead",
    short_bio: "Builds the public portfolio website and responsive landing pages.",
    responsibilities: "Public pages, services showcase, and chatbot widget UI.",
    skills: ["Next.js", "React", "Tailwind CSS", "Framer Motion"],
    tools: ["Vercel", "Figma", "GitHub"],
    expertise: ["Corporate Web Design", "Responsive UI"],
    projects_worked_on: [101, 103],
    achievements: ["Delivered Tilla-inspired corporate landing system"],
    github_url: "https://github.com/example/wonde",
    linkedin_url: null,
    portfolio_url: null,
    is_active: true,
  },
  {
    id: 3,
    slug: "jho",
    full_name: "Jho Mekonnen",
    email: "jho@companyportal.dev",
    avatar_url: null,
    role: "Backend & Database Engineer",
    short_bio: "Designs PostgreSQL schemas and Django REST Framework APIs.",
    responsibilities: "DRF APIs, auth permissions, and Render deployment.",
    skills: ["Python", "Django REST Framework", "PostgreSQL"],
    tools: ["Render", "Postman", "Docker"],
    expertise: ["API Architecture", "Database Security"],
    projects_worked_on: [101, 102, 104],
    achievements: ["Authored shared v1.2 REST contracts"],
    github_url: "https://github.com/example/jho",
    linkedin_url: null,
    portfolio_url: null,
    is_active: true,
  },
  {
    id: 4,
    slug: "fira",
    full_name: "Fira Bekele",
    email: "fira@companyportal.dev",
    avatar_url: null,
    role: "AI & Integration Engineer",
    short_bio: "Owns the company AI chatbot endpoint and knowledge base.",
    responsibilities: "LLM integration, prompt safety, and /api/chat/ endpoint.",
    skills: ["Python", "LLM APIs", "FastAPI", "Prompt Engineering"],
    tools: ["Gemini API", "GitHub"],
    expertise: ["Conversational AI", "Knowledge Retrieval"],
    projects_worked_on: [102, 103],
    achievements: ["Launched grounded company FAQ assistant"],
    github_url: "https://github.com/example/fira",
    linkedin_url: null,
    portfolio_url: null,
    is_active: true,
  },
];

export const PREVIEW_PROJECTS: Project[] = [
  {
    id: 101,
    slug: "company-portfolio-platform",
    title: "Company Portfolio & Admin Platform",
    thumbnail_url: null,
    short_description:
      "Unified corporate showcase with a private role-based operations dashboard and calendar.",
    detailed_description:
      "Full-stack company platform pairing a public corporate website with an authenticated Next.js Admin Dashboard backed by Django REST Framework and PostgreSQL.",
    technologies: ["Next.js", "TypeScript", "Tailwind CSS", "Django REST", "PostgreSQL"],
    category: "Web Platform",
    status: "Ongoing",
    progress: 72,
    start_date: "2026-10-15",
    completion_date: "2026-12-28",
    github_url: "https://github.com/example/company-platform",
    live_demo_url: "https://portal.example.com",
    is_published: true,
    is_featured: true,
    team_members: [1, 2, 3, 4],
  },
  {
    id: 102,
    slug: "enterprise-ai-assistant",
    title: "Client Inquiry AI Assistant",
    thumbnail_url: null,
    short_description:
      "Grounded conversational assistant answering visitor questions about services and team skills.",
    detailed_description:
      "Curated knowledge-base chatbot integrated into the public website to guide prospective clients using verified project and member data.",
    technologies: ["Python", "Django", "Gemini API", "Next.js"],
    category: "AI Integration",
    status: "Ongoing",
    progress: 58,
    start_date: "2026-11-04",
    completion_date: "2027-01-15",
    github_url: "https://github.com/example/ai-assistant",
    live_demo_url: null,
    is_published: false,
    is_featured: false,
    team_members: [1, 3, 4],
  },
  {
    id: 103,
    slug: "tilla-corporate-design-kit",
    title: "Corporate UI Design System",
    thumbnail_url: null,
    short_description:
      "Minimal, high-trust component library and layout standards shared across all apps.",
    detailed_description:
      "Reusable shadcn/ui and Tailwind CSS design tokens establishing consistent spacing, typography, and accessible form patterns across public and admin views.",
    technologies: ["TypeScript", "Tailwind CSS", "shadcn/ui", "Framer Motion"],
    category: "Design System",
    status: "Completed",
    progress: 100,
    start_date: "2026-08-20",
    completion_date: "2026-10-05",
    github_url: "https://github.com/example/design-system",
    live_demo_url: "https://ui.example.com",
    is_published: true,
    is_featured: true,
    team_members: [1, 2],
  },
  {
    id: 104,
    slug: "drf-core-auth-service",
    title: "Core Auth & Portfolio REST API",
    thumbnail_url: null,
    short_description:
      "PostgreSQL data layer and REST contracts powering projects, journals, and team profiles.",
    detailed_description:
      "Centralized Django REST Framework service enforcing owner-only privacy on weekly journals and admin permissions on landing-page publishing.",
    technologies: ["Python", "Django", "DRF", "PostgreSQL"],
    category: "Backend API",
    status: "Completed",
    progress: 100,
    start_date: "2026-09-01",
    completion_date: "2026-11-18",
    github_url: "https://github.com/example/core-api",
    live_demo_url: null,
    is_published: true,
    is_featured: false,
    team_members: [3],
  },
];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function buildPreviewCalendarEvents(referenceDate = new Date()): CalendarEvent[] {
  const year = referenceDate.getFullYear();
  const month = pad2(referenceDate.getMonth() + 1);
  const todayDay = pad2(referenceDate.getDate());

  return [
    {
      id: 501,
      title: "Admin Overview & Calendar QA",
      description:
        "Review project stat calculations, calendar CRUD, and responsive layout across viewports.",
      event_type: "milestone",
      event_date: `${year}-${month}-${todayDay}`,
      project_id: 101,
      created_by: "Zikra Ahmed",
    },
    {
      id: 502,
      title: "Weekly Engineering Sync",
      description:
        "Cross-team sync with Wonde, Jho, Fira, and Zikra to align API serializers and public site links.",
      event_type: "event",
      event_date: `${year}-${month}-08`,
      project_id: null,
      created_by: "Jho Mekonnen",
    },
    {
      id: 503,
      title: "v1.0 Portfolio Launch Cutoff",
      description:
        "Final freeze for published projects and team profiles ahead of Vercel and Render deployment.",
      event_type: "deadline",
      event_date: `${year}-${month}-22`,
      project_id: 101,
      created_by: "Wonde Tadesse",
    },
    {
      id: 504,
      title: "Chatbot Knowledge Base Review",
      description:
        "Validate /api/chat/ responses against approved project descriptions and services.",
      event_type: "event",
      event_date: `${year}-${month}-15`,
      project_id: 102,
      created_by: "Fira Bekele",
    },
    {
      id: 505,
      title: "AI Assistant Beta Milestone",
      description:
        "Complete staging integration between Wonde's floating drawer and Fira's /api/chat/ service.",
      event_type: "milestone",
      event_date: `${year}-${month}-27`,
      project_id: 102,
      created_by: "Fira Bekele",
    },
  ];
}
