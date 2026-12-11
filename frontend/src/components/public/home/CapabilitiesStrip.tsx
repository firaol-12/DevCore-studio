import { Globe, Server, Smartphone, Sparkles } from "lucide-react";
import type { LucideIcon } from "lucide-react";

interface Capability {
  title: string;
  description: string;
  icon: LucideIcon;
}

const CAPABILITIES: readonly Capability[] = [
  {
    title: "Full-Stack Web",
    description:
      "Responsive web applications built with Next.js, React, and TypeScript.",
    icon: Globe,
  },
  {
    title: "Backend & APIs",
    description:
      "Secure, documented REST APIs and data layers with Django and PostgreSQL.",
    icon: Server,
  },
  {
    title: "Mobile Apps",
    description:
      "Cross-platform apps for Android and iOS using React Native or Flutter.",
    icon: Smartphone,
  },
  {
    title: "AI Integration",
    description:
      "Practical LLM features and chat assistants, with sensible limits and fallbacks.",
    icon: Sparkles,
  },
];

export function CapabilitiesStrip() {
  return (
    <section
      aria-labelledby="capabilities-heading"
      className="border-y border-slate-200 bg-slate-50 py-10"
    >
      <div className="container-page">
        <h2 id="capabilities-heading" className="sr-only">
          What we build
        </h2>
        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {CAPABILITIES.map(({ title, description, icon: Icon }) => (
            <li key={title} className="flex items-start gap-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white">
                <Icon
                  className="size-5 text-[#1D4ED8]"
                  aria-hidden="true"
                />
              </span>
              <div>
                <h3 className="font-semibold text-slate-900">{title}</h3>
                <p className="mt-1 text-sm text-slate-600">{description}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
