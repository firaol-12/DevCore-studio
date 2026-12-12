import Link from "next/link";
import {
  Bot,
  Globe,
  Palette,
  Server,
  ShieldCheck,
  Smartphone,
  type LucideIcon,
} from "lucide-react";

import { SERVICES_LIST } from "@/config/site";
import type { ServiceItem } from "@/types/models";
import { Button } from "@/components/ui/button";
import { StaggerGroup, StaggerItem } from "./motion";

const ICONS: Record<ServiceItem["icon"], LucideIcon> = {
  globe: Globe,
  server: Server,
  smartphone: Smartphone,
  bot: Bot,
  palette: Palette,
  shield: ShieldCheck,
};

const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-pub-accent focus-visible:ring-offset-2";

export function ServicesPreview() {
  const count = SERVICES_LIST.length;

  return (
    <section
      className="bg-pub-page py-20 lg:py-24"
      aria-labelledby="services-preview-heading"
    >
      <div className="container-page">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-pub-muted">
            WHAT WE OFFER
          </p>
          <h2
            id="services-preview-heading"
            className="mt-3 max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl"
          >
            <span className="block text-pub-fg">Full-cycle engineering</span>
            <span className="block text-pub-accent">
              from first commit to production.
            </span>
          </h2>
        </div>

        <StaggerGroup
          as="ul"
          stagger={0.08}
          className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-6"
        >
          {SERVICES_LIST.map((service, index) => {
            const Icon = ICONS[service.icon];
            const lgSpan =
              count === 5 && index >= 3 ? "lg:col-span-3" : "lg:col-span-2";
            const orphan = count % 2 === 1 && index === count - 1;
            const spanClass = orphan ? `md:col-span-2 ${lgSpan}` : lgSpan;
            return (
              <StaggerItem
                as="li"
                key={service.slug}
                className={`flex ${spanClass}`}
              >
                <article className="group flex w-full flex-col rounded-2xl border border-pub-line bg-pub-card p-6 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-pub-line-hover hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                  <div className="flex items-start justify-between">
                    <span className="font-mono text-sm font-bold text-pub-muted">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="flex size-11 items-center justify-center rounded-xl bg-pub-alt text-pub-fg">
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                  </div>
                  <h3 className="mt-6 text-lg font-semibold text-pub-fg">
                    {service.title}
                  </h3>
                  <p className="mt-2 text-sm text-pub-fg-2">
                    {service.short_description}
                  </p>
                  <ul
                    className="mt-4 flex flex-wrap gap-2"
                    aria-label="Technologies"
                  >
                    {service.technologies.slice(0, 3).map((tech) => (
                      <li
                        key={tech}
                        className="rounded-full border border-pub-line bg-pub-alt px-2.5 py-0.5 font-mono text-xs text-pub-fg-2"
                      >
                        {tech}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={`/services?service=${service.slug}`}
                    className={`mt-auto inline-block self-start rounded-md pt-6 text-sm font-semibold text-pub-fg hover:text-pub-accent hover:underline ${focusRing}`}
                  >
                    Learn more
                    <span className="sr-only"> about {service.title}</span>{" "}
                    <span
                      aria-hidden="true"
                      className="inline-block transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none"
                    >
                      →
                    </span>
                  </Link>
                </article>
              </StaggerItem>
            );
          })}
        </StaggerGroup>

        <div className="mt-12 flex justify-center">
          <Button
            asChild
            className={`h-12 rounded-full bg-cobalt px-7 font-semibold text-white hover:bg-cobalt-hover ${focusRing}`}
          >
            <Link href="/services">View All Services</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
