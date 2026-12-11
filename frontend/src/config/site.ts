import type { ServiceItem } from "@/types/models";

/** Static public content for v1.0 (SRS v1.2, Sections 4.1-4.4). */

export const SITE_INFO = {
  // Placeholder brand name, editable.
  name: "DevCore Studio",
  tagline: "Engineering software that lasts.",
  description:
    "DevCore Studio is a team of software engineers building web, backend, mobile, and AI-powered products with clear communication and disciplined engineering.",
  contactEmail: "hello@yourteam.dev",
  location: "Ethiopia (EAT / UTC+3)",
  social: {
    // Placeholder URLs, replace with real profiles.
    github: "https://github.com/your-team",
    linkedin: "https://www.linkedin.com/company/your-team",
  },
} as const;

export interface NavItem {
  label: string;
  href: string;
}

export const PUBLIC_NAV_ITEMS: readonly NavItem[] = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about" },
  { label: "Services", href: "/services" },
  { label: "Projects & Products", href: "/projects" },
  { label: "Our Team", href: "/team" },
  { label: "Contact", href: "/contact" },
];

export interface TitleDescription {
  title: string;
  description: string;
}

export interface CtaLink {
  label: string;
  href: string;
}

export interface HeroContent {
  headline: string;
  subheadline: string;
  primaryCta: CtaLink;
  secondaryCta: CtaLink;
  pillars: readonly TitleDescription[];
}

export const HERO_CONTENT: HeroContent = {
  headline: "Reliable software, built by engineers who care about the craft.",
  subheadline:
    "We design and build web applications, APIs, mobile apps, and AI integrations, from first prototype to production.",
  primaryCta: { label: "Start a Project", href: "/contact" },
  secondaryCta: { label: "Explore Projects", href: "/projects" },
  pillars: [
    {
      title: "Clean Architecture",
      description:
        "Maintainable codebases with clear boundaries, so products stay easy to change as they grow.",
    },
    {
      title: "Full-Stack Delivery",
      description:
        "One team covering interface, API, database, and deployment without hand-off gaps.",
    },
    {
      title: "Practical AI",
      description:
        "AI features added where they solve a real problem, with sensible limits and fallbacks.",
    },
    {
      title: "Quality by Default",
      description:
        "Code review, testing, and secure defaults built into every stage of the work.",
    },
  ],
};

export interface CapabilityCategory {
  category: string;
  items: readonly string[];
}

export interface AboutContent {
  intro: string;
  mission: string;
  vision: string;
  values: readonly TitleDescription[];
  capabilities: readonly CapabilityCategory[];
  guidingPrinciple: string;
}

export const ABOUT_CONTENT: AboutContent = {
  intro:
    "We are a small team of software engineers based in Ethiopia. We work together on real products, review each other's code, and share what we learn. Our work spans web, backend, mobile, AI, and design.",
  mission:
    "To deliver dependable, well-engineered software that solves real problems for our clients while continuously strengthening the skills of our team.",
  vision:
    "To be a trusted engineering team known for quality work, honest communication, and a culture of shared growth.",
  values: [
    {
      title: "Understand First",
      description:
        "We start by learning the problem, the users, and the constraints before choosing a solution.",
    },
    {
      title: "Build Iteratively",
      description:
        "We ship in small, reviewable increments and gather feedback early and often.",
    },
    {
      title: "Review Together",
      description:
        "Every change is reviewed by a teammate, which raises quality and spreads knowledge.",
    },
    {
      title: "Communicate Clearly",
      description:
        "We share progress, risks, and decisions openly so there are no surprises.",
    },
  ],
  capabilities: [
    {
      category: "Frontend",
      items: ["Next.js", "React", "TypeScript", "Tailwind CSS"],
    },
    {
      category: "Backend",
      items: ["Python", "Django", "Django REST Framework", "PostgreSQL"],
    },
    {
      category: "Mobile",
      items: ["React Native", "Flutter"],
    },
    {
      category: "AI & Automation",
      items: ["LLM integration", "Chatbots", "Retrieval-augmented generation"],
    },
    {
      category: "Design",
      items: ["UI/UX design", "Wireframing", "Prototyping", "Figma"],
    },
  ],
  guidingPrinciple:
    "We don't just build software; we build our skills, support each other, and grow together as a team.",
};

export const SERVICES_LIST: ServiceItem[] = [
  {
    slug: "web-development",
    title: "Web Application Development",
    short_description:
      "Responsive, fast web applications built with modern frameworks.",
    full_description:
      "We build web applications ranging from public websites to authenticated dashboards. Each one is structured for maintainability, accessibility, and good performance across devices.",
    deliverables: [
      "Responsive front-end implementation",
      "Authentication and role-based access",
      "API integration",
      "Deployment-ready build",
    ],
    technologies: ["Next.js", "React", "TypeScript", "Tailwind CSS"],
    ideal_for:
      "Organizations that need a company website, customer portal, or internal tool.",
    icon: "globe",
  },
  {
    slug: "backend-api",
    title: "Backend & API Engineering",
    short_description:
      "Secure, well-documented APIs and data layers for your products.",
    full_description:
      "We design and implement backend services with clear data models, validated inputs, and documented endpoints, so front-end and mobile clients can integrate with confidence.",
    deliverables: [
      "REST API design and implementation",
      "Database schema and migrations",
      "Authentication and permissions",
      "API documentation",
    ],
    technologies: ["Python", "Django", "Django REST Framework", "PostgreSQL"],
    ideal_for:
      "Teams that need a dependable backend for a new product or an existing client app.",
    icon: "server",
  },
  {
    slug: "mobile-development",
    title: "Mobile Application Development",
    short_description:
      "Cross-platform mobile apps that connect to your backend.",
    full_description:
      "We build mobile applications for Android and iOS that share a single codebase where practical, with attention to usability, offline behavior, and API integration.",
    deliverables: [
      "Cross-platform app for Android and iOS",
      "Backend and API integration",
      "Secure local data handling",
      "Release build preparation",
    ],
    technologies: ["React Native", "Flutter", "TypeScript"],
    ideal_for:
      "Businesses that want a mobile companion to their web platform or a new mobile-first product.",
    icon: "smartphone",
  },
  {
    slug: "ai-integration",
    title: "AI Integration & Chatbots",
    short_description:
      "Add practical AI features and chat assistants to your product.",
    full_description:
      "We integrate language models and related services into existing products, including chat assistants grounded in your own content, with sensible limits and fallbacks.",
    deliverables: [
      "Chatbot design and implementation",
      "LLM API integration",
      "Content-grounded responses",
      "Usage and error handling",
    ],
    technologies: ["Python", "Django", "LLM APIs", "Next.js"],
    ideal_for:
      "Teams that want to add support, search, or assistant features to an existing product.",
    icon: "bot",
  },
  {
    slug: "ui-ux-design",
    title: "UI/UX Design & Prototyping",
    short_description:
      "Clear interfaces and interactive prototypes before development starts.",
    full_description:
      "We turn requirements into user flows, wireframes, and interactive prototypes, so ideas can be reviewed and refined before they are built.",
    deliverables: [
      "User flows and wireframes",
      "High-fidelity interface designs",
      "Interactive prototype",
      "Design handoff for development",
    ],
    technologies: ["Figma", "Tailwind CSS", "shadcn/ui"],
    ideal_for:
      "Teams validating a product idea or preparing a clear brief for development.",
    icon: "palette",
  },
];
