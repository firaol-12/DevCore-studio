import Link from "next/link";
import {
  Bot,
  Globe,
  Palette,
  Server,
  Smartphone,
  type LucideIcon,
} from "lucide-react";

import { SERVICES_LIST } from "@/config/site";
import type { ServiceItem } from "@/types/models";
import { Badge } from "@/components/ui/badge";

const ICONS: Record<ServiceItem["icon"], LucideIcon> = {
  globe: Globe,
  server: Server,
  smartphone: Smartphone,
  bot: Bot,
  palette: Palette,
};

const focusRing =
  "outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2";

export function ServicesPreview() {
  return (
    <section className="bg-white py-20" aria-labelledby="services-preview-heading">
      <div className="container-page">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#1D4ED8] sm:text-sm">
              What We Do
            </p>
            <h2
              id="services-preview-heading"
              className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl"
            >
              Services built for real products
            </h2>
            <p className="mt-3 text-slate-600">
              From interface to API to AI features, we cover the full path from
              idea to production.
            </p>
          </div>
          <Link
            href="/services"
            className={`shrink-0 rounded-md font-semibold text-[#1D4ED8] hover:underline ${focusRing}`}
          >
            Explore All Services →
          </Link>
        </div>

        <ul className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {SERVICES_LIST.map((service) => {
            const Icon = ICONS[service.icon];
            return (
              <li key={service.slug} className="flex">
                <article className="flex w-full flex-col rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-slate-300">
                  <div className="flex size-11 items-center justify-center rounded-lg bg-slate-100 text-[#1D4ED8]">
                    <Icon className="size-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900">
                    {service.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600">
                    {service.short_description}
                  </p>
                  <ul
                    className="mt-4 flex flex-wrap gap-2"
                    aria-label="Technologies"
                  >
                    {service.technologies.slice(0, 3).map((tech) => (
                      <li key={tech}>
                        <Badge variant="outline" className="font-mono text-xs">
                          {tech}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={`/services?service=${service.slug}`}
                    className={`mt-auto inline-block self-start rounded-md pt-6 text-sm font-semibold text-[#1D4ED8] hover:underline ${focusRing}`}
                  >
                    Learn more →
                  </Link>
                </article>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
