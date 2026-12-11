import Link from "next/link";
import { Blocks, Code, Layers, ShieldCheck, Sparkles } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { HERO_CONTENT } from "@/config/site";
import { Button } from "@/components/ui/button";
import { FadeUp } from "./FadeUp";

const PILLAR_ICONS: readonly LucideIcon[] = [Blocks, Layers, Sparkles, ShieldCheck];

const GRID_STYLE = {
  backgroundImage: "radial-gradient(#cbd5e1 1px, transparent 1px)",
  backgroundSize: "24px 24px",
  maskImage: "radial-gradient(ellipse at center, #000 30%, transparent 75%)",
  WebkitMaskImage:
    "radial-gradient(ellipse at center, #000 30%, transparent 75%)",
} as const;

export function HeroSection() {
  const { headline, subheadline, primaryCta, secondaryCta, pillars } =
    HERO_CONTENT;

  return (
    <section className="relative overflow-hidden bg-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={GRID_STYLE}
      />

      <div className="container-page relative py-16 lg:py-24">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <FadeUp className="lg:col-span-7">
            <span className="inline-flex items-center rounded-full border border-blue-200 bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#1D4ED8] sm:text-sm">
              Software Engineering &amp; AI Team
            </span>

            <h1 className="mt-6 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              {headline}
            </h1>

            <p className="mt-6 max-w-xl text-lg text-slate-600">
              {subheadline}
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button
                asChild
                className="h-11 bg-[#1D4ED8] px-6 text-base text-white hover:bg-[#1E40AF]"
              >
                <Link href={primaryCta.href}>{primaryCta.label}</Link>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-11 border-slate-300 bg-white px-6 text-base text-slate-900 hover:bg-slate-50"
              >
                <Link href={secondaryCta.href}>{secondaryCta.label}</Link>
              </Button>
            </div>

            <p className="mt-8 font-mono text-xs text-slate-500">
              Next.js · TypeScript · Django DRF · PostgreSQL · AI
            </p>
          </FadeUp>

          <FadeUp delay={0.1} className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-800 bg-[#0B1120] p-6 text-white sm:p-8">
              <ul className="flex flex-col gap-6">
                {pillars.map((pillar, index) => {
                  const Icon = PILLAR_ICONS[index] ?? Code;
                  return (
                    <li key={pillar.title} className="flex items-start gap-4">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900">
                        <Icon
                          className="size-5 text-blue-300"
                          aria-hidden="true"
                        />
                      </span>
                      <div>
                        <h2 className="text-base font-semibold text-white">
                          {pillar.title}
                        </h2>
                        <p className="mt-1 text-sm text-slate-300">
                          {pillar.description}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </FadeUp>
        </div>
      </div>
    </section>
  );
}
