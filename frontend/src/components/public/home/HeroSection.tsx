import Link from "next/link";

import { HERO_CONTENT } from "@/config/site";
import { Button } from "@/components/ui/button";
import { HeroEngineeringShowcase } from "./HeroEngineeringShowcase";
import { HeroEntrance, HeroEntranceItem } from "./HeroEntrance";

// The hero headline is design copy split into two lines for two-tone styling.
// site.ts HERO_CONTENT.headline is the long-form version (outside this task's scope).
const HEADLINE_LINE_ONE = "Reliable software,";
const HEADLINE_LINE_TWO = "built to last.";

const TECH_STACK = [
  "Next.js",
  "TypeScript",
  "React",
  "Django DRF",
  "PostgreSQL",
  "Flutter",
  "AI Systems",
] as const;

const GRID_STYLE = {
  backgroundImage: "radial-gradient(#cbd5e1 1px, transparent 1px)",
  backgroundSize: "24px 24px",
  maskImage: "radial-gradient(ellipse at center, #000 30%, transparent 75%)",
  WebkitMaskImage:
    "radial-gradient(ellipse at center, #000 30%, transparent 75%)",
} as const;

export function HeroSection() {
  const { subheadline, primaryCta } = HERO_CONTENT;

  return (
    <section className="relative overflow-hidden bg-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={GRID_STYLE}
      />

      <div className="container-page relative py-14 text-center lg:py-22">
        <HeroEntrance>
          <HeroEntranceItem>
            <span className="inline-flex rounded-full border border-[#1D4ED8]/20 bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#1D4ED8]">
              Software Engineering &amp; AI Team
            </span>
          </HeroEntranceItem>

          <HeroEntranceItem>
            <h1 className="mx-auto mt-6 max-w-4xl text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
              <span className="block text-slate-900">{HEADLINE_LINE_ONE}</span>
              <span className="block text-[#1D4ED8]">{HEADLINE_LINE_TWO}</span>
            </h1>
          </HeroEntranceItem>

          <HeroEntranceItem>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600">
              {subheadline}
            </p>
          </HeroEntranceItem>

          <HeroEntranceItem className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              asChild
              className="h-12 rounded-full bg-[#1D4ED8] px-7 font-semibold text-white transition-colors hover:bg-[#1E40AF] focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              <Link href={primaryCta.href}>Start a Project</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="h-12 rounded-full border border-slate-300 bg-white px-7 font-semibold text-slate-900 transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              <Link href="/projects">See Our Work</Link>
            </Button>
          </HeroEntranceItem>

          <HeroEntranceItem className="mt-10">
            <ul
              aria-label="Technology stack"
              className="flex flex-wrap justify-center gap-2"
            >
              {TECH_STACK.map((tech) => (
                <li
                  key={tech}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-mono text-xs text-slate-600"
                >
                  {tech}
                </li>
              ))}
            </ul>
          </HeroEntranceItem>
        </HeroEntrance>

        <div className="mt-12 mx-auto max-w-5xl text-left">
          <HeroEngineeringShowcase />
        </div>
      </div>
    </section>
  );
}
