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
    role: "Frontend, Flutter Mobile & Cybersecurity Engineer",
    short_bio:
      "Builds the public website in Next.js and TypeScript, develops cross-platform Flutter mobile apps, and works on application security and hardening.",
    responsibilities: [
      "Public website pages and responsive layouts",
      "Cross-platform Flutter mobile apps",
      "Application security reviews and hardening",
      "Public API integration",
    ],
    skills: ["Next.js", "TypeScript", "React", "Flutter", "Dart", "OWASP", "Secure Coding"],
    tools: ["Tailwind CSS", "shadcn/ui", "Git", "Android Studio", "Security Audits"],
    expertise: ["Public web interfaces", "Flutter mobile development", "Application security"],
    projects_worked_on: ["project-portfolio-platform", "project-ai-chatbot", "project-ui-kit"],
    achievements: [
      "Built the public website for this platform",
      "Built the chatbot widget interface on the public site",
      "Applied OWASP-based security checks to the platform's frontend",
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
    role: "Frontend Engineer & UI/UX Designer",
    short_bio:
      "Designs the interface system and builds the Admin Portal frontend, and supports the backend where needed.",
    responsibilities: [
      "Interface design systems",
      "Admin Portal frontend",
      "UX workflows for admin tasks",
      "Backend support when needed",
    ],
    skills: ["Figma", "React", "Next.js", "TypeScript", "Design Systems", "Accessibility", "UX Design"],
    tools: ["Figma", "Tailwind CSS", "shadcn/ui", "Git", "Storybook"],
    expertise: ["Design systems", "Admin dashboard interfaces", "Accessible UX workflows"],
    projects_worked_on: ["project-portfolio-platform", "project-ui-kit", "project-internal-draft"],
    achievements: [
      "Designed the shared UI kit components used across the platform",
      "Designed the Admin Portal layout and workflows",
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
    role: "Full-Stack Developer & Machine Learning Engineer",
    short_bio:
      "Designs the Django REST backend and PostgreSQL data model for the platform, and builds machine learning pipelines.",
    responsibilities: [
      "Django REST Framework backend architecture",
      "PostgreSQL data modeling",
      "Authentication and role-based permissions",
      "Machine learning pipelines",
    ],
    skills: [
      "Python",
      "Django",
      "Django REST Framework",
      "PostgreSQL",
      "Machine Learning",
      "Data Pipelines",
      "REST API Design",
    ],
    tools: ["Docker", "Git", "Postman", "Jupyter"],
    expertise: ["Backend architecture", "Database modeling", "Machine learning pipelines"],
    projects_worked_on: [
      "project-portfolio-platform",
      "project-ai-chatbot",
      "project-rest-api",
      "project-internal-draft",
    ],
    achievements: [
      "Designed the PostgreSQL data model for the platform",
      "Built the portfolio REST API with role-based permissions",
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
    role: "Full-Stack Developer & AI Engineer",
    short_bio:
      "Builds full-stack web features and the company AI chatbot behind the /api/chat/ endpoint, integrating LLM providers.",
    responsibilities: [
      "Full-stack web features",
      "The /api/chat/ chatbot endpoint",
      "LLM API integrations",
      "Prompt design and company knowledge base",
    ],
    skills: [
      "Next.js",
      "TypeScript",
      "Python",
      "Django REST Framework",
      "LLM APIs",
      "Prompt Design",
    ],
    tools: ["Git", "Postman", "VS Code", "Docker"],
    expertise: ["Chatbot systems", "LLM integration", "Full-stack web development"],
    projects_worked_on: ["project-portfolio-platform", "project-ai-chatbot", "project-rest-api"],
    achievements: [
      "Built the /api/chat/ endpoint for the company chatbot",
      "Prepared the curated company knowledge base used by the chatbot",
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
