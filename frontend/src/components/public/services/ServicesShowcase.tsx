"use client";

import { useRef, useState, useId, type KeyboardEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Bot,
  CheckCircle2,
  ChevronRight,
  Globe,
  Palette,
  Server,
  ShieldCheck,
  Smartphone,
  type LucideIcon,
} from "lucide-react";

import { SERVICES_LIST } from "@/config/site";
import type { ServiceItem } from "@/types/models";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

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

function findService(slug: string | null): ServiceItem | undefined {
  return slug ? SERVICES_LIST.find((s) => s.slug === slug) : undefined;
}

interface ServiceDetailProps {
  service: ServiceItem;
  panelId: string;
  tabId: string;
  headingId: string;
}

function ServiceDetail({
  service,
  panelId,
  tabId,
  headingId,
}: ServiceDetailProps) {
  const Icon = ICONS[service.icon];
  return (
    <div
      role="tabpanel"
      id={panelId}
      aria-labelledby={tabId}
      tabIndex={0}
      className={`rounded-2xl border border-pub-line bg-pub-card p-6 sm:p-8 lg:p-10 ${focusRing}`}
    >
      <div className="flex items-start gap-4">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-pub-alt text-pub-fg">
          <Icon className="size-6" aria-hidden="true" />
        </div>
        <h2
          id={headingId}
          className="text-2xl font-bold tracking-tight text-pub-fg sm:text-3xl"
        >
          {service.title}
        </h2>
      </div>
      <p className="mt-4 text-pub-fg-2">{service.full_description}</p>

      <h3 className="mt-8 text-sm font-semibold uppercase tracking-wide text-pub-fg">
        Key Deliverables
      </h3>
      <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {service.deliverables.map((item) => (
          <li key={item} className="flex items-start gap-2 text-sm text-pub-fg-2">
            <CheckCircle2
              className="mt-0.5 size-4 shrink-0 text-pub-fg-2"
              aria-hidden="true"
            />
            <span>{item}</span>
          </li>
        ))}
      </ul>

      <h3 className="mt-8 text-sm font-semibold uppercase tracking-wide text-pub-fg">
        Technologies &amp; Practices
      </h3>
      <ul className="mt-3 flex flex-wrap gap-2">
        {service.technologies.map((tech) => (
          <li key={tech}>
            <Badge variant="outline" className="border-pub-line bg-pub-alt font-mono text-xs text-pub-fg-2">
              {tech}
            </Badge>
          </li>
        ))}
      </ul>

      <h3 className="mt-8 text-sm font-semibold uppercase tracking-wide text-pub-fg">
        Ideal For
      </h3>
      <p className="mt-3 rounded-xl border border-pub-line bg-pub-alt p-4 text-sm text-pub-fg-2">
        {service.ideal_for}
      </p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button
          asChild
          className="h-12 w-full rounded-full bg-cobalt px-7 font-semibold text-white outline-none transition-colors hover:bg-cobalt-hover focus-visible:ring-2 focus-visible:ring-pub-accent focus-visible:ring-offset-2 sm:w-auto"
        >
          <Link href={`/contact?service=${service.slug}`}>
            Inquire About This Service
          </Link>
        </Button>
        <Button
          asChild
          className="h-12 w-full rounded-full border border-pub-line-strong bg-pub-card px-7 font-semibold text-pub-fg outline-none transition-colors hover:bg-pub-alt focus-visible:ring-2 focus-visible:ring-pub-accent focus-visible:ring-offset-2 sm:w-auto"
        >
          <Link href="/projects">View Our Projects</Link>
        </Button>
      </div>
    </div>
  );
}

export function ServicesShowcase() {
  const searchParams = useSearchParams();
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const baseId = useId();
  const desktopTabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const mobileTabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const active =
    findService(selectedSlug) ??
    findService(searchParams.get("service")) ??
    SERVICES_LIST[0];

  if (!active) return null;

  const activeIndex = SERVICES_LIST.findIndex((s) => s.slug === active.slug);

  function select(slug: string) {
    setSelectedSlug(slug);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("service", slug);
      window.history.replaceState(window.history.state, "", url.toString());
    }
  }

  function handleKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    refs: React.RefObject<Array<HTMLButtonElement | null>>,
    vertical: boolean,
  ) {
    const count = SERVICES_LIST.length;
    const prevKey = vertical ? "ArrowUp" : "ArrowLeft";
    const nextKey = vertical ? "ArrowDown" : "ArrowRight";
    let next: number;
    switch (event.key) {
      case prevKey:
        next = (activeIndex - 1 + count) % count;
        break;
      case nextKey:
        next = (activeIndex + 1) % count;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = count - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    const target = SERVICES_LIST[next];
    if (!target) return;
    select(target.slug);
    refs.current[next]?.focus();
  }

  const desktopPrefix = `${baseId}-desktop`;
  const mobilePrefix = `${baseId}-mobile`;

  return (
    <div>
      {/* Desktop */}
      <div className="hidden items-start gap-8 lg:grid lg:grid-cols-12">
        <div
          role="tablist"
          aria-orientation="vertical"
          aria-label="Services"
          className="flex flex-col gap-2 lg:col-span-4 lg:sticky lg:top-24"
        >
          {SERVICES_LIST.map((service, index) => {
            const Icon = ICONS[service.icon];
            const isActive = service.slug === active.slug;
            return (
              <button
                key={service.slug}
                ref={(el) => {
                  desktopTabRefs.current[index] = el;
                }}
                type="button"
                role="tab"
                id={`${desktopPrefix}-tab-${service.slug}`}
                aria-selected={isActive}
                aria-controls={`${desktopPrefix}-panel`}
                tabIndex={isActive ? 0 : -1}
                onClick={() => select(service.slug)}
                onKeyDown={(e) => handleKeyDown(e, desktopTabRefs, true)}
                className={`relative flex w-full items-center gap-3 rounded-xl p-4 text-left transition-colors ${focusRing} ${
                  isActive
                    ? "border border-cobalt/30 bg-pub-card"
                    : "border border-transparent text-pub-fg-2 hover:bg-pub-alt"
                }`}
              >
                {isActive ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-cobalt"
                  />
                ) : null}
                <span
                  className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${
                    isActive
                      ? "bg-cobalt/10 text-pub-accent"
                      : "bg-pub-alt text-pub-fg"
                  }`}
                >
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={`block text-sm ${
                      isActive
                        ? "font-bold text-pub-fg"
                        : "font-medium text-pub-fg-2"
                    }`}
                  >
                    {service.title}
                  </span>
                  {isActive ? null : (
                    <span className="mt-0.5 block truncate text-xs text-pub-muted">
                      {service.short_description}
                    </span>
                  )}
                </span>
                {isActive ? (
                  <ChevronRight
                    className="size-4 shrink-0 text-pub-accent"
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
        <div className="lg:col-span-8">
          <ServiceDetail
            service={active}
            panelId={`${desktopPrefix}-panel`}
            tabId={`${desktopPrefix}-tab-${active.slug}`}
            headingId={`${desktopPrefix}-heading`}
          />
        </div>
      </div>

      {/* Mobile / tablet */}
      <div className="lg:hidden">
        <div
          role="tablist"
          aria-orientation="horizontal"
          aria-label="Services"
          className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-2"
        >
          {SERVICES_LIST.map((service, index) => {
            const Icon = ICONS[service.icon];
            const isActive = service.slug === active.slug;
            return (
              <button
                key={service.slug}
                ref={(el) => {
                  mobileTabRefs.current[index] = el;
                }}
                type="button"
                role="tab"
                id={`${mobilePrefix}-tab-${service.slug}`}
                aria-selected={isActive}
                aria-controls={`${mobilePrefix}-panel`}
                tabIndex={isActive ? 0 : -1}
                onClick={() => select(service.slug)}
                onKeyDown={(e) => handleKeyDown(e, mobileTabRefs, false)}
                className={`flex shrink-0 snap-start items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-colors ${focusRing} ${
                  isActive
                    ? "border-cobalt bg-cobalt text-white"
                    : "border-pub-line-strong bg-pub-card text-pub-fg-2 hover:bg-pub-alt"
                }`}
              >
                <Icon className="size-4" aria-hidden="true" />
                {service.title}
              </button>
            );
          })}
        </div>
        <div className="mt-4">
          <ServiceDetail
            service={active}
            panelId={`${mobilePrefix}-panel`}
            tabId={`${mobilePrefix}-tab-${active.slug}`}
            headingId={`${mobilePrefix}-heading`}
          />
        </div>
      </div>
    </div>
  );
}
