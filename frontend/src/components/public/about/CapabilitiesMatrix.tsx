import {
  Monitor,
  PenTool,
  Server,
  ShieldCheck,
  Smartphone,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { ABOUT_CONTENT, type CapabilityIconKey } from "@/config/site";

const ICONS: Record<CapabilityIconKey, LucideIcon> = {
  monitor: Monitor,
  server: Server,
  smartphone: Smartphone,
  sparkles: Sparkles,
  shield: ShieldCheck,
  "pen-tool": PenTool,
};

export function CapabilitiesMatrix() {
  const { capabilities, capabilitiesIntro } = ABOUT_CONTENT;

  return (
    <section className="bg-pub-page py-16 lg:py-20">
      <div className="container-page">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-pub-fg sm:text-4xl">
            Technical Capabilities
          </h2>
          <p className="mt-4 text-base leading-relaxed text-pub-fg-2">
            {capabilitiesIntro}
          </p>
        </div>

        <ul className="mt-10 grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3">
          {capabilities.map(({ category, description, icon, items }) => {
            const Icon = ICONS[icon];

            return (
              <li
                key={category}
                className="flex h-full flex-col rounded-xl border border-pub-line bg-pub-card p-6 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-pub-line-hover hover:shadow-sm motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex size-11 items-center justify-center rounded-xl bg-pub-alt text-pub-fg"
                >
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-4 text-lg font-semibold text-pub-fg">
                  {category}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-pub-fg-2">
                  {description}
                </p>
                <ul className="mt-auto flex flex-wrap gap-2 pt-5">
                  {items.map((item) => (
                    <li key={item}>
                      <Badge
                        variant="outline"
                        className="rounded-full border-pub-line bg-pub-alt font-mono text-xs text-pub-fg-2"
                      >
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
