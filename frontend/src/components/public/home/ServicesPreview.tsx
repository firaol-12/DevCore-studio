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
  "outline-none focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2";

export function ServicesPreview() {
  const count = SERVICES_LIST.length;

  return (
    <section
      className="bg-white py-20 lg:py-24"
      aria-labelledby="services-preview-heading"
    >
      <div className="container-page">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-ah-muted-text">
            WHAT WE OFFER
          </p>
          <h2
            id="services-preview-heading"
            className="mt-3 max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl"
          >
            <span className="block text-ah-midnight">Full-cycle engineering</span>
            <span className="block text-cobalt">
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
                <article className="group flex w-full flex-col rounded-2xl border border-ah-frost/50 bg-white p-6 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-ah-muted/60 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                  <div className="flex items-start justify-between">
                    <span className="font-mono text-sm font-bold text-ah-muted-text">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <div className="flex size-11 items-center justify-center rounded-xl bg-ah-ice text-ah-midnight">
                      <Icon className="size-5" aria-hidden="true" />
                    </div>
                  </div>
                  <h3 className="mt-6 text-lg font-semibold text-ah-midnight">
                    {service.title}
                  </h3>
                  <p className="mt-2 text-sm text-ah-marine">
                    {service.short_description}
                  </p>
                  <ul
                    className="mt-4 flex flex-wrap gap-2"
                    aria-label="Technologies"
                  >
                    {service.technologies.slice(0, 3).map((tech) => (
                      <li
                        key={tech}
                        className="rounded-full border border-ah-frost/50 bg-ah-ice px-2.5 py-0.5 font-mono text-xs text-ah-marine"
                      >
                        {tech}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={`/services?service=${service.slug}`}
                    className={`mt-auto inline-block self-start rounded-md pt-6 text-sm font-semibold text-ah-midnight hover:text-cobalt hover:underline ${focusRing}`}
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
