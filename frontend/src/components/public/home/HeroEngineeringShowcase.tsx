"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { Bot, Database, Globe, RotateCcw, Server } from "lucide-react";
import type { LucideIcon } from "lucide-react";

type LayerId = "web" | "api" | "db" | "ai";
type LayerIcon = "globe" | "server" | "database" | "bot";
type LogKind = "cmd" | "ok" | "live";
type LogLine = { kind: LogKind; text: string };

type Layer = {
  id: LayerId;
  label: string;
  sub: string;
  icon: LayerIcon;
};

const LAYERS: readonly Layer[] = [
  { id: "web", label: "Next.js Web", sub: "App Router · TypeScript", icon: "globe" },
  { id: "api", label: "Django DRF API", sub: "REST · Auth · Permissions", icon: "server" },
  { id: "db", label: "PostgreSQL DB", sub: "Schema · Migrations", icon: "database" },
  { id: "ai", label: "AI Assistant", sub: "/api/chat/ · Curated context", icon: "bot" },
];

const ICONS: Record<LayerIcon, LucideIcon> = {
  globe: Globe,
  server: Server,
  database: Database,
  bot: Bot,
};

const LOGS: Record<LayerId, readonly LogLine[]> = {
  web: [
    { kind: "cmd", text: "$ npm run build" },
    { kind: "ok", text: "✓ Type check passed" },
    { kind: "ok", text: "✓ Lint passed" },
    { kind: "ok", text: "✓ Static pages generated" },
    { kind: "live", text: "→ Deployed to Vercel preview" },
  ],
  api: [
    { kind: "cmd", text: "$ python manage.py check --deploy" },
    { kind: "ok", text: "✓ System check passed" },
    { kind: "ok", text: "✓ Permissions configured" },
    { kind: "ok", text: "✓ Serializers validated" },
    { kind: "live", text: "→ API live on Render" },
  ],
  db: [
    { kind: "cmd", text: "$ python manage.py migrate" },
    { kind: "ok", text: "✓ Schema migrations found" },
    { kind: "ok", text: "✓ Constraints verified" },
    { kind: "ok", text: "✓ Seed data loaded" },
    { kind: "live", text: "→ Migrations applied" },
  ],
  ai: [
    { kind: "cmd", text: "$ curl -X POST /api/chat/" },
    { kind: "ok", text: "✓ Request validated" },
    { kind: "ok", text: "✓ Curated context loaded" },
    { kind: "ok", text: "✓ Response generated" },
    { kind: "live", text: "→ Assistant responding with curated company context" },
  ],
};

const LINE_COUNT = 5;
const LINE_DELAY_MS = 420;

const BUTTON_H = 52;
const BUTTON_GAP = 8;
const STACK_H = LAYERS.length * BUTTON_H + (LAYERS.length - 1) * BUTTON_GAP;
const HUB_Y = STACK_H / 2;
const BEAM_X = 96;

const LINE_COLOR: Record<LogKind, string> = {
  cmd: "text-white",
  ok: "text-emerald-400",
  live: "text-[#60A5FA] font-semibold",
};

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

  const [active, setActive] = useState<LayerId>("web");
  const [visibleCount, setVisibleCount] = useState(1);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const schedule = useCallback(() => {
    clearTimers();
    for (let n = 1; n <= LINE_COUNT; n += 1) {
      const id = window.setTimeout(() => setVisibleCount(n), n * LINE_DELAY_MS);
      timersRef.current.push(id);
    }
  }, [clearTimers]);

  useEffect(() => {
    if (reduceMotion) return undefined;
    schedule();
    return clearTimers;
  }, [reduceMotion, schedule, clearTimers]);

  const restart = (next: LayerId) => {
    setActive(next);
    setVisibleCount(0);
    if (!reduceMotion) schedule();
  };

  const shown = reduceMotion ? LINE_COUNT : visibleCount;
  const lines = LOGS[active].slice(0, shown);
  const activeLayer = LAYERS.find((l) => l.id === active) ?? LAYERS[0];
  const finished = shown >= LINE_COUNT;

  return (
    <section aria-label="DevCore production pipeline demo">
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
              devcore-platform — production pipeline
            </p>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
              <span aria-hidden="true" className="relative inline-flex size-1.5">
                {animateLoops ? (
                  <motion.span
                    className="absolute inset-0 rounded-full bg-emerald-400"
                    initial={{ scale: 1, opacity: 0.6 }}
                    animate={{ scale: 2.2, opacity: 0 }}
                    transition={{ duration: 1.6, ease: "easeOut", repeat: Infinity }}
                  />
                ) : null}
                <span className="relative size-1.5 rounded-full bg-emerald-400" />
              </span>
              Live Sync
            </span>
            <button
              type="button"
              aria-label="Replay terminal output"
              onClick={() => restart(active)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-1.5 py-1 text-xs text-slate-300 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]"
            >
              <RotateCcw aria-hidden="true" className="size-3.5" />
              Replay
            </button>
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
                  {LAYERS.map((layer) => {
                    const Icon = ICONS[layer.icon];
                    const isActive = layer.id === active;
                    return (
                      <button
                        key={layer.id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => restart(layer.id)}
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
                            {layer.label}
                          </span>
                          <span className="hidden truncate font-mono text-[11px] text-slate-400 sm:block">
                            {layer.sub}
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
                  {LAYERS.map((layer, i) => {
                    const isActive = layer.id === active;
                    const d = beamPath(i);
                    return (
                      <g key={layer.id}>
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
                    v1.0 Live
                  </span>
                </div>
              </div>
            </div>

            <div className="min-w-0 bg-slate-950/75 p-5 font-mono text-xs sm:p-7 lg:col-span-5">
              <p className="truncate text-slate-400">
                $ tail -f deploy.log · {activeLayer.label}
              </p>
              <div
                role="log"
                aria-live="polite"
                aria-label={`Deploy output for ${activeLayer.label}`}
                className="mt-4 min-h-[150px] space-y-1.5"
              >
                {lines.map((line, i) => (
                  <motion.p
                    key={`${active}-${i}`}
                    className={`break-words ${LINE_COLOR[line.kind]}`}
                    initial={reduceMotion ? false : { opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    {line.text}
                  </motion.p>
                ))}
                {finished ? (
                  animateLoops ? (
                    <motion.span
                      aria-hidden="true"
                      className="inline-block h-4 w-2 bg-slate-300 align-middle"
                      initial={{ opacity: 1 }}
                      animate={{ opacity: 0 }}
                      transition={{
                        duration: 0.5,
                        ease: "linear",
                        repeat: Infinity,
                        repeatType: "reverse",
                      }}
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="inline-block h-4 w-2 bg-slate-300 align-middle"
                    />
                  )
                ) : null}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
