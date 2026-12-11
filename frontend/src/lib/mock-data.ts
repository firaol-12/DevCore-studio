import type { Project, TeamMember } from "@/types/models";

/** Placeholder data used until the Django API is available. */

export const MOCK_PROJECTS: Project[] = [
  {
    id: "project-portfolio-platform",
    slug: "company-portfolio-platform",
    title: "Company Portfolio & Team Platform",
    thumbnail_url: null,
    short_description:
      "A public website and admin dashboard that presents the team, its services and its projects.",
    detailed_description:
      "A Next.js public website backed by a Django REST API and PostgreSQL. Admins manage projects, team profiles and landing page content from a protected dashboard, and published changes appear on the public site.",
    technologies: ["Next.js", "TypeScript", "Tailwind CSS", "Django REST Framework", "PostgreSQL"],
    category: "Web Platform",
    status: "Ongoing",
    progress: 60,
    start_date: "2025-01-13",
    completion_date: null,
    github_url: "https://github.com/yourteam/company-portfolio-platform",
    live_demo_url: null,
    is_published: true,
    is_featured: true,
    team_members: ["member-wonde", "member-zikra", "member-jho", "member-fira"],
  },
  {
    id: "project-ai-chatbot",
    slug: "ai-chatbot-assistant",
    title: "AI Chatbot Assistant",
    thumbnail_url: null,
    short_description:
      "A floating chat assistant that answers visitor questions from a curated company knowledge base.",
    detailed_description:
      "A chatbot widget on the public site that calls a /api/chat/ endpoint. The endpoint sends the visitor's question and curated company context to an LLM provider and returns the reply.",
    technologies: ["Next.js", "TypeScript", "Django REST Framework", "LLM API"],
    category: "AI",
    status: "Ongoing",
    progress: 45,
    start_date: "2025-02-03",
    completion_date: null,
    github_url: null,
    live_demo_url: null,
    is_published: true,
    is_featured: true,
    team_members: ["member-wonde", "member-jho", "member-fira"],
  },
  {
    id: "project-ui-kit",
    slug: "design-system-ui-kit",
    title: "Design System & UI Kit",
    thumbnail_url: null,
    short_description:
      "A shared set of accessible, responsive UI components used by the public site and the admin dashboard.",
    detailed_description:
      "Reusable components built with shadcn/ui and Tailwind CSS, with shared colour and spacing tokens so the public website and admin dashboard look consistent.",
    technologies: ["React", "TypeScript", "Tailwind CSS", "shadcn/ui"],
    category: "UI/UX",
    status: "Completed",
    progress: 100,
    start_date: "2024-10-07",
    completion_date: "2024-12-20",
    github_url: "https://github.com/yourteam/design-system-ui-kit",
    live_demo_url: "https://ui-kit.yourteam.dev",
    is_published: true,
    is_featured: false,
    team_members: ["member-wonde", "member-zikra"],
  },
  {
    id: "project-rest-api",
    slug: "portfolio-rest-api",
    title: "Portfolio REST API",
    thumbnail_url: null,
    short_description:
      "Public and admin REST endpoints for projects, team profiles, calendar events and contact messages.",
    detailed_description:
      "A Django REST Framework service on PostgreSQL with token authentication and role-based permissions. Public endpoints return only published data, and admin endpoints require authentication.",
    technologies: ["Python", "Django", "Django REST Framework", "PostgreSQL"],
    category: "Backend",
    status: "Completed",
    progress: 100,
    start_date: "2024-09-02",
    completion_date: "2024-11-29",
    github_url: "https://github.com/yourteam/portfolio-rest-api",
    live_demo_url: null,
    is_published: true,
    is_featured: true,
    team_members: ["member-jho", "member-fira"],
  },
  {
    id: "project-internal-draft",
    slug: "internal-draft-tool",
    title: "Internal Draft Tool",
    thumbnail_url: null,
    short_description: "An internal planning tool that is not yet ready for public display.",
    detailed_description:
      "Draft project used by the team for internal planning. It stays unpublished and must never appear on the public website.",
    technologies: ["Next.js", "Django REST Framework", "PostgreSQL"],
    category: "Internal",
    status: "Ongoing",
    progress: 20,
    start_date: "2025-03-10",
    completion_date: null,
    github_url: null,
    live_demo_url: null,
    is_published: false,
    is_featured: false,
    team_members: ["member-zikra", "member-jho"],
  },
];

export const MOCK_TEAM_MEMBERS: TeamMember[] = [
  {
    id: "member-wonde",
    slug: "wonde",
    full_name: "Wonde",
    email: "wonde@yourteam.dev",
    avatar_url: null,
    role: "Frontend Developer — Public Web & UI",
    short_bio:
      "Builds the public website and the floating chatbot interface, with a focus on responsive layouts and accessible components.",
    responsibilities: [
      "Public website pages and responsive layouts",
      "Floating AI chatbot UI",
      "Public API integration",
    ],
    skills: ["React", "Next.js", "TypeScript", "Responsive Design"],
    tools: ["Tailwind CSS", "shadcn/ui", "Git", "Figma"],
    expertise: ["Public web interfaces", "Component design", "Accessibility"],
    projects_worked_on: ["project-portfolio-platform", "project-ai-chatbot", "project-ui-kit"],
    achievements: [
      "Delivered the shared UI kit used by the public site and admin dashboard",
      "Built the first version of the chatbot widget",
    ],
    github_url: "https://github.com/yourteam-wonde",
    linkedin_url: "https://www.linkedin.com/in/yourteam-wonde",
    portfolio_url: null,
    is_active: true,
  },
  {
    id: "member-zikra",
    slug: "zikra",
    full_name: "Zikra",
    email: "zikra@yourteam.dev",
    avatar_url: null,
    role: "Frontend Developer — Admin Dashboard & UX",
    short_bio:
      "Designs and builds the protected admin dashboard, including team, calendar and content management screens.",
    responsibilities: [
      "Admin dashboard screens",
      "Landing page content management UI",
      "Admin API integration",
    ],
    skills: ["React", "Next.js", "TypeScript", "UX Design"],
    tools: ["Tailwind CSS", "shadcn/ui", "Git", "Figma"],
    expertise: ["Dashboard interfaces", "Forms and validation", "User experience"],
    projects_worked_on: ["project-portfolio-platform", "project-ui-kit", "project-internal-draft"],
    achievements: [
      "Contributed form and table components to the shared UI kit",
      "Designed the admin dashboard layout",
    ],
    github_url: "https://github.com/yourteam-zikra",
    linkedin_url: null,
    portfolio_url: "https://zikra.yourteam.dev",
    is_active: true,
  },
  {
    id: "member-jho",
    slug: "jho",
    full_name: "Jho",
    email: "jho@yourteam.dev",
    avatar_url: null,
    role: "Backend Engineer — Django DRF & PostgreSQL",
    short_bio:
      "Designs the database schema and builds the Django REST APIs, authentication and deployment for the platform.",
    responsibilities: [
      "PostgreSQL schema design",
      "Authentication and authorization",
      "Public and admin REST APIs",
      "Backend deployment",
    ],
    skills: ["Python", "Django", "Django REST Framework", "PostgreSQL"],
    tools: ["Docker", "Git", "Postman"],
    expertise: ["API design", "Database modelling", "Access control"],
    projects_worked_on: [
      "project-portfolio-platform",
      "project-ai-chatbot",
      "project-rest-api",
      "project-internal-draft",
    ],
    achievements: [
      "Delivered the first working version of the portfolio REST API",
      "Set up role-based permissions for admin endpoints",
    ],
    github_url: "https://github.com/yourteam-jho",
    linkedin_url: "https://www.linkedin.com/in/yourteam-jho",
    portfolio_url: null,
    is_active: true,
  },
  {
    id: "member-fira",
    slug: "fira",
    full_name: "Fira",
    email: "fira@yourteam.dev",
    avatar_url: null,
    role: "AI Engineer — LLM & Chatbot Systems",
    short_bio:
      "Selects the LLM provider, curates the company knowledge base and builds the chat endpoint behind the assistant.",
    responsibilities: [
      "LLM provider selection",
      "Curated company knowledge base",
      "The /api/chat/ endpoint",
      "Integration coordination with the frontend",
    ],
    skills: ["Python", "Prompt Engineering", "LLM Integration", "REST APIs"],
    tools: ["Django REST Framework", "Git", "Postman"],
    expertise: ["Chatbot systems", "Knowledge base curation"],
    projects_worked_on: ["project-portfolio-platform", "project-ai-chatbot", "project-rest-api"],
    achievements: [
      "Prepared the first curated knowledge base for the chatbot",
      "Defined the chat request and response format with the frontend",
    ],
    github_url: null,
    linkedin_url: "https://www.linkedin.com/in/yourteam-fira",
    portfolio_url: null,
    is_active: true,
  },
];

/** Members referenced by project.team_members, in project order. Unknown ids are skipped. */
export function resolveProjectMembers(project: Project, members: TeamMember[]): TeamMember[] {
  const byId = new Map(members.map((m) => [m.id, m]));
  return project.team_members.flatMap((id) => {
    const member = byId.get(id);
    return member ? [member] : [];
  });
}

/** Published projects listed in member.projects_worked_on. */
export function resolveMemberProjects(member: TeamMember, projects: Project[]): Project[] {
  const ids = new Set(member.projects_worked_on);
  return projects.filter((p) => p.is_published === true && ids.has(p.id));
}
