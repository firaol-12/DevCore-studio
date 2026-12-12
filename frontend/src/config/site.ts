import type { ServiceItem } from "@/types/models";

/** Static public content for v1.0 (SRS v1.2, Sections 4.1-4.4). */

export const SITE_INFO = {
  // Placeholder brand name, editable.
  name: "DevCore Studio",
  tagline: "Engineering software that lasts.",
  description:
    "DevCore Studio is a team of software engineers building web, backend, mobile, and AI-powered products with clear communication and disciplined engineering.",
  contactEmail: "hello@devcore.studio",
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
        "Maintainable codebases with clear boundaries, so products stay easy to evolve as they grow.",
    },
    {
      title: "Web & Mobile Delivery",
      description:
        "One team shipping Next.js web apps, Django APIs, and cross-platform Flutter mobile apps without hand-off gaps.",
    },
    {
      title: "Applied AI & ML",
      description:
        "Practical LLM assistants and machine learning workflows grounded in real data, with clear limits and fallbacks.",
    },
    {
      title: "Security by Default",
      description:
        "Auth hardening, OWASP-aligned API validation, and security reviews built into every stage of delivery.",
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
      items: ["Flutter", "Dart"],
    },
    {
      category: "AI & Automation",
      items: [
        "Machine learning",
        "LLM integration",
        "Chatbots",
        "Retrieval-augmented generation",
      ],
    },
    {
      category: "Security",
      items: ["Auth & RBAC", "OWASP practices", "API hardening", "Security reviews"],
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
      "Responsive web applications with a Django REST API and PostgreSQL behind them.",
    full_description:
      "We build web applications from public websites to authenticated dashboards, including the backend. The front end is built with Next.js and TypeScript, and the API and database are built with Django REST Framework and PostgreSQL.",
    deliverables: [
      "Responsive front-end implementation",
      "Django REST APIs with documentation",
      "PostgreSQL schema design and migrations",
      "Deployment-ready build",
    ],
    technologies: [
      "Next.js",
      "TypeScript",
      "Tailwind CSS",
      "Django REST Framework",
      "PostgreSQL",
    ],
    ideal_for:
      "Organizations that need a company website, customer portal, or internal tool with its own backend.",
    icon: "globe",
  },
  {
    slug: "mobile-development",
    title: "Mobile Application Development (Flutter)",
    short_description:
      "Android and iOS apps from a single Flutter codebase that connect to your API.",
    full_description:
      "We build mobile applications in Flutter and Dart that run on both Android and iOS from one codebase. The apps connect to your backend over REST APIs and handle local data carefully.",
    deliverables: [
      "Flutter app for Android and iOS",
      "REST API integration",
      "Secure local data handling",
      "Release build preparation",
    ],
    technologies: ["Flutter", "Dart", "REST APIs", "Firebase"],
    ideal_for:
      "Businesses that want a mobile companion to their web platform or a new mobile-first product.",
    icon: "smartphone",
  },
  {
    slug: "ai-integration",
    title: "AI & Machine Learning Integration",
    short_description:
      "Add chat assistants and custom machine learning models to your product.",
    full_description:
      "We build LLM assistants that answer from your own company data, and train custom machine learning models with the data pipelines they need. We connect both to your backend with input checks, usage limits, and fallbacks.",
    deliverables: [
      "LLM assistant grounded in company data",
      "Custom ML model training and evaluation",
      "Data pipelines for training and inference",
      "Backend integration with guardrails",
    ],
    technologies: ["Python", "scikit-learn", "PyTorch", "LLM APIs", "Django"],
    ideal_for:
      "Teams that want to add assistants, search, or predictions to an existing product.",
    icon: "bot",
  },
  {
    slug: "cybersecurity",
    title: "Cybersecurity & Application Hardening",
    short_description:
      "Review and strengthen the security of your web and API applications.",
    full_description:
      "We harden authentication, access control, and sessions, and validate API inputs following OWASP guidance. We also review applications before launch and fix the vulnerabilities we find.",
    deliverables: [
      "Authentication, RBAC, and session hardening",
      "OWASP-aligned API and input validation",
      "Pre-launch security review",
      "Vulnerability fixes and a written report",
    ],
    technologies: ["OWASP guidelines", "Django", "JWT", "OAuth 2.0"],
    ideal_for:
      "Teams preparing to launch, or running an application that has not had a security review.",
    icon: "shield",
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
