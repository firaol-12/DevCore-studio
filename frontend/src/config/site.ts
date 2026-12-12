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
    // Optional: set to a https://t.me/... URL to show a Telegram link.
    telegram: "",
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

export type CapabilityIconKey =
  | "monitor"
  | "server"
  | "smartphone"
  | "sparkles"
  | "shield"
  | "pen-tool";

export interface CapabilityCategory {
  category: string;
  description: string;
  icon: CapabilityIconKey;
  items: readonly string[];
}

export interface AboutContent {
  headline: { lead: string; accent: string };
  intro: string;
  principleLabel: string;
  engineeringPrinciple: string;
  mission: string;
  vision: string;
  valuesIntro: string;
  values: readonly TitleDescription[];
  capabilitiesIntro: string;
  capabilities: readonly CapabilityCategory[];
  cta: { heading: string; body: string };
  /** Team motto from the SRS. Not currently rendered on the About page. */
  guidingPrinciple: string;
}

export const ABOUT_CONTENT: AboutContent = {
  headline: {
    lead: "Built in Ethiopia.",
    accent: "Engineered for production.",
  },
  intro:
    "DevCore Studio is a multidisciplinary software engineering studio based in Ethiopia, partnering with startups, businesses, and organizations locally and worldwide. Our four-person team owns the full product lifecycle in-house—from UI/UX design and cross-platform Flutter apps to Next.js web platforms, Django APIs, applied machine learning, and security hardening.",
  principleLabel: "OUR ENGINEERING PRINCIPLE",
  engineeringPrinciple:
    "Great software isn't just shipped—it's architected for clarity, hardened for security, and built to outlast its first release.",
  mission:
    "To partner with startups, businesses, and organizations to design, build, and secure production-grade web, mobile, and AI software—delivering measurable value without hand-off friction.",
  vision:
    "To set a benchmark for modern software engineering from Ethiopia—recognized globally for clean architecture, dependable delivery, and resilient digital products.",
  valuesIntro:
    "The engineering standards that guide how we scope, build, and ship every product.",
  values: [
    {
      title: "Architecture Before Code",
      description:
        "We map domain requirements, data models, and system boundaries before writing the first line, preventing costly rewrites later.",
    },
    {
      title: "End-to-End Ownership",
      description:
        "One cohesive team handles interface design, web, Flutter mobile, backend APIs, and deployment—no fragmented hand-offs.",
    },
    {
      title: "Peer-Reviewed & Secure",
      description:
        "Every feature goes through structured code review, automated checks, and security-first defaults before reaching production.",
    },
    {
      title: "Transparent Milestones",
      description:
        "Clients stay in the loop with clear scopes, predictable demos, and direct communication with the engineers building their product.",
    },
  ],
  capabilitiesIntro:
    "Full-lifecycle engineering under one roof—from interface systems and mobile apps to backend APIs, machine learning, and security.",
  capabilities: [
    {
      category: "Frontend",
      description:
        "Fast, accessible web interfaces engineered for clarity and maintainability.",
      icon: "monitor",
      items: ["Next.js", "React", "TypeScript", "Tailwind CSS"],
    },
    {
      category: "Backend & APIs",
      description:
        "Scalable REST services, relational schemas, and dependable business logic.",
      icon: "server",
      items: ["Python", "Django", "Django REST Framework", "PostgreSQL"],
    },
    {
      category: "Mobile (Flutter)",
      description:
        "Cross-platform iOS and Android apps built from a single, high-performance codebase.",
      icon: "smartphone",
      items: ["Flutter", "Dart", "REST API Sync", "State Management"],
    },
    {
      category: "AI & Machine Learning",
      description:
        "Practical LLM assistants and ML workflows grounded in real operational data.",
      icon: "sparkles",
      items: [
        "Machine Learning",
        "LLM Integration",
        "AI Chatbots",
        "Data Pipelines",
      ],
    },
    {
      category: "Cybersecurity",
      description:
        "Proactive application hardening, access control, and pre-launch security reviews.",
      icon: "shield",
      items: ["Auth & RBAC", "OWASP Practices", "API Hardening", "Security Audits"],
    },
    {
      category: "UI/UX Design",
      description:
        "Structured design systems and interactive prototypes built for real users.",
      icon: "pen-tool",
      items: ["UI/UX Design", "Design Systems", "Wireframing", "Figma"],
    },
  ],
  cta: {
    heading: `Ready to build with ${SITE_INFO.name}?`,
    body: "Meet the engineers behind the work, or share your project scope to get started.",
  },
  guidingPrinciple:
    "We don't just build software; we build our skills, support each other, and grow together as a team.",
};

export const SERVICES_LIST: ServiceItem[] = [
  {
    slug: "web-development",
    title: "Web Application Development",
    short_description:
      "Responsive web apps with a documented Django API and PostgreSQL behind them.",
    full_description:
      "We build web applications from public websites to authenticated dashboards, including the backend. The front end runs on Next.js and TypeScript, backed by Django REST Framework and PostgreSQL.",
    deliverables: [
      "Responsive Next.js frontend",
      "Documented Django REST APIs",
      "Relational PostgreSQL schema & migrations",
      "Production deployment & handover",
    ],
    technologies: [
      "Next.js",
      "React",
      "TypeScript",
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
      "iOS and Android apps from a single Flutter codebase, synced to your API.",
    full_description:
      "We build Flutter and Dart apps that ship to iOS and Android from one codebase. They sync with your backend over REST and keep state predictable.",
    deliverables: [
      "Single-codebase iOS & Android build",
      "Clean state & offline-aware API integration",
      "Responsive 60fps UI",
      "Store-ready release packaging",
    ],
    technologies: [
      "Flutter",
      "Dart",
      "iOS & Android",
      "REST API Sync",
      "State Management",
    ],
    ideal_for:
      "Businesses that want a mobile companion to their web platform or a new mobile-first product.",
    icon: "smartphone",
  },
  {
    slug: "ai-integration",
    title: "AI & Machine Learning Integration",
    short_description:
      "Domain-grounded AI assistants and custom ML workflows for your product.",
    full_description:
      "We build assistants that answer from your own curated data, and ML workflows with the data pipelines they depend on. Both connect to your backend with input checks, guardrails, and fallbacks.",
    deliverables: [
      "Curated, domain-grounded AI assistants",
      "Custom ML workflows & model integration",
      "Backend API guardrails & fallbacks",
      "Evaluation & latency tuning",
    ],
    technologies: [
      "Python",
      "LLM Integration",
      "Machine Learning",
      "AI Assistants",
      "Data Pipelines",
    ],
    ideal_for:
      "Teams that want to add assistants, search, or predictions to an existing product.",
    icon: "bot",
  },
  {
    slug: "cybersecurity",
    title: "Cybersecurity & Application Hardening",
    short_description:
      "Security reviews and hardening for your web and API applications.",
    full_description:
      "We harden authentication, access control, and sessions, and validate API inputs against OWASP guidance. We review applications before launch and report what needs fixing.",
    deliverables: [
      "Authentication, session & RBAC hardening",
      "OWASP-aligned input & API validation",
      "Pre-launch code & configuration review",
      "Actionable remediation report",
    ],
    technologies: [
      "Auth & RBAC",
      "OWASP Standards",
      "API Hardening",
      "Security Reviews",
      "Data Protection",
    ],
    ideal_for:
      "Teams preparing to launch, or running an application that has not had a security review.",
    icon: "shield",
  },
  {
    slug: "ui-ux-design",
    title: "UI/UX Design & Prototyping",
    short_description:
      "Clear interfaces and clickable prototypes before development starts.",
    full_description:
      "We turn requirements into user flows, wireframes, and a reusable design system. Clickable Figma prototypes let you review ideas before they are built.",
    deliverables: [
      "User flows & information architecture",
      "Reusable component design system",
      "Clickable Figma prototypes",
      "Developer-ready handoff specs",
    ],
    technologies: [
      "UI/UX Design",
      "Design Systems",
      "Wireframing",
      "Interactive Prototypes",
      "Figma",
    ],
    ideal_for:
      "Teams validating a product idea or preparing a clear brief for development.",
    icon: "palette",
  },
];

export const DELIVERY_STAGES: readonly TitleDescription[] = [
  {
    title: "Discovery & Scope",
    description:
      "We align on business goals, user workflows, and technical constraints before defining a focused build plan.",
  },
  {
    title: "Architecture & Design",
    description:
      "We finalize data models, API contracts, and UI prototypes so engineering starts with zero ambiguity.",
  },
  {
    title: "Iterative Engineering",
    description:
      "We ship in reviewable milestones with peer code review and automated checks at every step.",
  },
  {
    title: "Security Review & Launch",
    description:
      "We run pre-launch security hardening, deploy cleanly to production, and hand over clear documentation.",
  },
];
