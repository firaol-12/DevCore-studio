import {
  Code,
  Monitor,
  PenTool,
  Server,
  Smartphone,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { ABOUT_CONTENT } from "@/config/site";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Frontend: Monitor,
  Backend: Server,
  Mobile: Smartphone,
  "AI & Automation": Sparkles,
  Design: PenTool,
};

const FALLBACK_ICON: LucideIcon = Code;

const CATEGORY_CONTEXT: Record<string, string> = {
  Frontend: "Interfaces for the web, built with modern frameworks.",
  Backend: "APIs and data layers that clients can build on.",
  Mobile: "Mobile applications for iOS and Android.",
  "AI & Automation": "AI features added where they solve a real problem.",
  Design: "Design work from early sketches through to prototypes.",
};

export function CapabilitiesMatrix() {
  const { capabilities } = ABOUT_CONTENT;

  return (
    <section className="bg-white py-16 lg:py-20">
      <div className="container-page">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Technical Capabilities
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            Our team covers the interface, the API, and the data behind it, so
            a product can move from idea to deployment within one team.
          </p>
        </div>

        <ul className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {capabilities.map(({ category, items }) => {
            const Icon = CATEGORY_ICONS[category] ?? FALLBACK_ICON;
            const context = CATEGORY_CONTEXT[category];

            return (
              <li
                key={category}
                className="rounded-xl border border-slate-200 p-6 transition-colors hover:border-slate-300"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex size-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700"
                >
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">
                  {category}
                </h3>
                {context ? (
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">
                    {context}
                  </p>
                ) : null}
                <ul className="mt-4 flex flex-wrap gap-2">
                  {items.map((item) => (
                    <li key={item}>
                      <Badge variant="outline" className="font-mono text-xs">
                        {item}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
