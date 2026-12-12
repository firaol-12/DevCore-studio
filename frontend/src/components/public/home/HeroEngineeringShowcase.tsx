"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  BrainCircuit,
  Check,
  Layers,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

type PillarId = "mobile" | "web" | "ai" | "security";

type Pillar = {
  id: PillarId;
  label: string;
  sub: string;
  icon: LucideIcon;
  serviceSlug: string;
  kicker: string;
  description: string;
  deliverables: readonly [string, string, string];
  tech: readonly string[];
};

const PILLARS: readonly Pillar[] = [
  {
    id: "mobile",
    label: "Flutter Mobile",
    sub: "iOS · Android · Cross-Platform",
    icon: Smartphone,
    serviceSlug: "mobile-development",
    kicker: "CAPABILITY · FLUTTER MOBILE",
    description:
      "We build Flutter apps from a single codebase and connect them to your backend over REST. We ship release-ready builds for both app stores.",
    deliverables: [
      "Single-codebase iOS & Android apps",
      "Clean state management & REST API sync",
      "Smooth 60fps UI & release-ready builds",
    ],
    tech: ["Flutter", "Dart", "iOS & Android", "REST API Sync"],
  },
  {
    id: "web",
    label: "Full-Stack Web",
    sub: "Next.js · Django DRF · PostgreSQL",
    icon: Layers,
    serviceSlug: "web-development",
    kicker: "CAPABILITY · FULL-STACK WEB",
    description:
      "We build typed Next.js frontends on top of Django REST APIs and PostgreSQL. The code stays readable so your team can keep extending it.",
    deliverables: [
      "Type-safe Next.js & TypeScript frontends",
      "Scalable Django REST APIs & PostgreSQL schemas",
      "Responsive design systems built for maintainability",
    ],
    tech: ["Next.js", "TypeScript", "Django DRF", "PostgreSQL"],
  },
  {
    id: "ai",
    label: "AI & Machine Learning",
    sub: "LLMs · ML Models · Automation",
    icon: BrainCircuit,
    serviceSlug: "ai-integration",
    kicker: "CAPABILITY · AI & MACHINE LEARNING",
    description:
      "We add LLM assistants and custom models to products where they solve a clear problem. They run behind your backend with defined limits on what they can do.",
    deliverables: [
      "Practical LLM assistants grounded in your data",
      "Custom machine learning models & data pipelines",
      "Safe backend integration with clear guardrails",
    ],
    tech: ["Python", "LLM Integration", "Machine Learning", "Data Pipelines"],
  },
  {
    id: "security",
    label: "Cybersecurity",
    sub: "OWASP · Auth · API Hardening",
    icon: ShieldCheck,
    serviceSlug: "cybersecurity",
    kicker: "CAPABILITY · CYBERSECURITY",
    description:
      "We design authentication and access control into the product from the start. Before launch, we review the app against common OWASP risks and fix what we find.",
    deliverables: [
      "Auth, RBAC & session hardening",
      "OWASP-aligned API & input validation",
      "Pre-launch security reviews & vulnerability fixes",
    ],
    tech: ["Auth & RBAC", "OWASP Standards", "API Hardening", "Security Reviews"],
  },
];

const BUTTON_H = 52;
const BUTTON_GAP = 8;
const STACK_H = PILLARS.length * BUTTON_H + (PILLARS.length - 1) * BUTTON_GAP;
const HUB_Y = STACK_H / 2;
const BEAM_X = 96;

function beamPath(index: number): string {
  const y = index * (BUTTON_H + BUTTON_GAP) + BUTTON_H / 2;
  const mid = BEAM_X / 2;
  return `M 0 ${y} C ${mid} ${y}, ${mid} ${HUB_Y}, ${BEAM_X} ${HUB_Y}`;
}

export function HeroEngineeringShowcase() {
  const containerRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion() ?? false;
  const inView = useInView(containerRef, { margin: "0px 0px -10% 0px" });
  const animateLoops = inView && !reduceMotion;

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "center center"],
  });
  const scale = useTransform(scrollYProgress, [0, 1], [0.97, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [16, 0]);

  const [active, setActive] = useState<PillarId>(PILLARS[0].id);
  const activePillar = PILLARS.find((p) => p.id === active) ?? PILLARS[0];

  const briefContent = (
    <>
      <p className="font-mono text-[11px] uppercase tracking-widest text-[#60A5FA]">
        {activePillar.kicker}
      </p>
      <h3 className="mt-2 text-lg font-semibold text-white">
        {activePillar.label}
      </h3>
      <p className="mt-3 text-sm leading-relaxed text-slate-300">
        {activePillar.description}
      </p>
      <ul className="mt-5 space-y-2.5">
        {activePillar.deliverables.map((item) => (
          <li key={item} className="flex items-start gap-2.5">
            <Check
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-emerald-400"
            />
            <span className="min-w-0 text-sm text-slate-200">{item}</span>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap gap-2">
        {activePillar.tech.map((t) => (
          <span
            key={t}
            className="rounded-full border border-slate-700 px-2.5 py-0.5 font-mono text-[11px] text-slate-300"
          >
            {t}
          </span>
        ))}
      </div>
      <Link
        href={`/contact?service=${activePillar.serviceSlug}`}
        className="group mt-6 inline-flex items-center gap-1 text-sm font-semibold text-[#60A5FA] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
      >
        Discuss a {activePillar.label} project
        <span
          aria-hidden="true"
          className="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
        >
          →
        </span>
      </Link>
    </>
  );

  return (
    <section aria-label="DevCore Studio engineering capabilities">
      <div ref={containerRef}>
        <motion.div
          style={reduceMotion ? { scale: 1, y: 0 } : { scale, y }}
          className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0B1120] text-white shadow-2xl"
        >
          {animateLoops ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px overflow-hidden"
            >
              <motion.div
                className="h-px w-1/3 bg-gradient-to-r from-transparent via-[#3B82F6] to-transparent"
                initial={{ x: "-100%" }}
                animate={{ x: ["-100%", "300%"] }}
                transition={{ duration: 4, ease: "linear", repeat: Infinity }}
              />
            </div>
          ) : null}

          <div className="flex items-center gap-3 border-b border-slate-800/90 px-4 py-3">
            <div aria-hidden="true" className="flex shrink-0 items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-slate-700" />
              <span className="size-2.5 rounded-full bg-slate-700" />
              <span className="size-2.5 rounded-full bg-slate-700" />
            </div>
            <p className="min-w-0 flex-1 truncate font-mono text-xs text-slate-400">
              devcore-studio — engineering capabilities
            </p>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-emerald-400"
              />
              Production
            </span>
          </div>

          <div className="grid grid-cols-1 divide-y divide-slate-800/90 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
            <div className="min-w-0 p-5 sm:p-7 lg:col-span-7">
              <p className="mb-4 font-mono text-[11px] uppercase tracking-widest text-slate-400">
                Select a layer
              </p>
              <div className="grid grid-cols-[minmax(0,1fr)_56px_auto] items-center sm:grid-cols-[minmax(0,1fr)_96px_auto]">
                <div
                  className="flex min-w-0 flex-col"
                  style={{ gap: BUTTON_GAP }}
                >
                  {PILLARS.map((pillar) => {
                    const Icon = pillar.icon;
                    const isActive = pillar.id === active;
                    return (
                      <button
                        key={pillar.id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => setActive(pillar.id)}
                        style={{ height: BUTTON_H }}
                        className={`flex min-w-0 items-center gap-3 rounded-xl border px-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] ${
                          isActive
                            ? "border-[#3B82F6]/60 bg-[#1D4ED8]/15"
                            : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
                        }`}
                      >
                        <Icon
                          aria-hidden="true"
                          className={`size-4 shrink-0 ${isActive ? "text-[#60A5FA]" : "text-slate-400"}`}
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-white">
                            {pillar.label}
                          </span>
                          <span className="hidden truncate font-mono text-[11px] text-slate-400 sm:block">
                            {pillar.sub}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                <svg
                  aria-hidden="true"
                  className="pointer-events-none w-full"
                  style={{ height: STACK_H }}
                  viewBox={`0 0 ${BEAM_X} ${STACK_H}`}
                  preserveAspectRatio="none"
                  fill="none"
                >
                  {PILLARS.map((pillar, i) => {
                    const isActive = pillar.id === active;
                    const d = beamPath(i);
                    return (
                      <g key={pillar.id}>
                        <path
                          d={d}
                          stroke="#1E293B"
                          strokeWidth={1.5}
                          vectorEffect="non-scaling-stroke"
                        />
                        {reduceMotion ? (
                          <path
                            d={d}
                            stroke="#60A5FA"
                            strokeWidth={isActive ? 2.5 : 1.5}
                            opacity={isActive ? 1 : 0.35}
                            vectorEffect="non-scaling-stroke"
                          />
                        ) : (
                          <motion.path
                            d={d}
                            stroke="#60A5FA"
                            strokeWidth={isActive ? 2.5 : 1.5}
                            strokeLinecap="round"
                            vectorEffect="non-scaling-stroke"
                            pathLength={100}
                            strokeDasharray="12 88"
                            initial={{ strokeDashoffset: 100 }}
                            animate={
                              animateLoops
                                ? { strokeDashoffset: [100, 0] }
                                : { strokeDashoffset: 100 }
                            }
                            style={{ opacity: isActive ? 1 : 0.35 }}
                            transition={{
                              duration: isActive ? 1.4 : 2.2,
                              ease: "linear",
                              repeat: Infinity,
                              delay: i * 0.4,
                            }}
                          />
                        )}
                      </g>
                    );
                  })}
                </svg>

                <div className="flex flex-col items-center gap-2">
                  <div className="grid size-20 place-items-center rounded-2xl bg-[#1D4ED8] shadow-[0_0_40px_rgba(29,78,216,0.45)] sm:size-24">
                    <span aria-hidden="true" className="text-3xl font-bold">
                      D
                    </span>
                  </div>
                  <span className="rounded-full border border-slate-700 bg-slate-900/80 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                    Production
                  </span>
                </div>
              </div>
            </div>

            <div
              aria-live="polite"
              className="min-h-[300px] min-w-0 bg-slate-950/75 p-5 sm:p-7 lg:col-span-5"
            >
              {reduceMotion ? (
                <div key={active}>{briefContent}</div>
              ) : (
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={active}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                  >
                    {briefContent}
                  </motion.div>
                </AnimatePresence>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
