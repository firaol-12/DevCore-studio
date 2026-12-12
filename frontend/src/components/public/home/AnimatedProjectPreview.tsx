"use client";

import type { CSSProperties, ReactNode } from "react";
import {
  motion,
  useReducedMotion,
  type TargetAndTransition,
  type Transition,
} from "framer-motion";

type Variant = "web" | "ai" | "backend" | "default";

function pickVariant(category: string): Variant {
  const c = category.toLowerCase();
  if (c.includes("web") || c.includes("platform")) return "web";
  if (/\bai\b/.test(c) || c.includes("chat") || c.includes("llm")) return "ai";
  if (c.includes("backend") || c.includes("api") || c.includes("data")) {
    return "backend";
  }
  return "default";
}

function monogram(category: string): string {
  const first = category.split(/[^A-Za-z0-9]+/).find(Boolean) ?? "";
  if (first.length === 0) return "•";
  return (first.length <= 3 ? first : first.charAt(0)).toUpperCase();
}

const LINE = "#475569";
const LINE_SOFT = "#334155";
const COBALT = "#1D4ED8";
const BLUE = "#3B82F6";
const SKY = "#60A5FA";
const EMERALD = "#34D399";
const MUTED = "#94A3B8";
const MONO = "var(--font-mono)";

const boxOrigin: CSSProperties = {
  transformBox: "fill-box",
  transformOrigin: "center",
};

/** Returns animate/transition props: looping when animated, final state otherwise. */
function drive(
  animated: boolean,
  loop: TargetAndTransition,
  still: TargetAndTransition,
  transition: Transition,
) {
  return {
    initial: false as const,
    animate: animated ? loop : still,
    transition: animated ? { repeat: Infinity, ...transition } : { duration: 0 },
  };
}

function Label({
  x,
  y,
  children,
  fill = MUTED,
  anchor = "middle",
}: {
  x: number;
  y: number;
  children: ReactNode;
  fill?: string;
  anchor?: "start" | "middle" | "end";
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      dominantBaseline="middle"
      fontFamily={MONO}
      fontSize={9}
      fill={fill}
    >
      {children}
    </text>
  );
}

const URL_LABEL_MAX = 22;

function truncateLabel(label: string): string {
  return label.length > URL_LABEL_MAX
    ? `${label.slice(0, URL_LABEL_MAX - 1)}…`
    : label;
}

function WebVariant({
  animated,
  urlLabel,
}: {
  animated: boolean;
  urlLabel: string;
}) {
  const shimmer = (i: number) =>
    drive(
      animated,
      { opacity: [0.35, 0.8, 0.35] },
      { opacity: 0.6 },
      { duration: 2.4, delay: i * 0.25, ease: "easeInOut" },
    );
  return (
    <>
      <rect x="20" y="10" width="280" height="180" rx="8" fill="none" stroke={LINE} strokeWidth="1.25" />
      <path d="M20 34H300" stroke={LINE_SOFT} strokeWidth="1" />
      <circle cx="34" cy="22" r="3" fill={LINE} />
      <circle cx="44" cy="22" r="3" fill={LINE} />
      <circle cx="54" cy="22" r="3" fill={SKY} />
      <rect x="70" y="16" width="130" height="12" rx="6" fill="none" stroke={LINE_SOFT} />
      <Label x={80} y={22.5} anchor="start">{truncateLabel(urlLabel)}</Label>

      <motion.path
        d="M28 10H292"
        pathLength={100}
        stroke={SKY}
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
        strokeDasharray="12 200"
        {...drive(animated, { strokeDashoffset: [12, -100] }, { strokeDashoffset: -44 }, {
          duration: 2.8,
          ease: "linear",
        })}
      />

      <motion.rect x="34" y="44" width="252" height="44" rx="4" fill={COBALT} {...shimmer(0)} />
      <motion.rect x="34" y="98" width="180" height="6" rx="3" fill={LINE} {...shimmer(1)} />
      <motion.rect x="34" y="110" width="130" height="6" rx="3" fill={LINE} {...shimmer(2)} />
      <motion.rect x="34" y="128" width="78" height="50" rx="4" fill={LINE_SOFT} {...shimmer(3)} />
      <motion.rect x="121" y="128" width="78" height="50" rx="4" fill={LINE_SOFT} {...shimmer(4)} />
      <motion.rect x="208" y="128" width="78" height="50" rx="4" fill={LINE_SOFT} {...shimmer(5)} />

      <motion.circle
        cx="252"
        cy="22"
        r="3"
        fill="none"
        stroke={EMERALD}
        strokeWidth="1"
        style={boxOrigin}
        {...drive(animated, { scale: [1, 2.6], opacity: [0.7, 0] }, { scale: 1, opacity: 0 }, {
          duration: 1.8,
          ease: "easeOut",
        })}
      />
      <circle cx="252" cy="22" r="3" fill={EMERALD} />
      <Label x={260} y={22.5} fill={EMERALD} anchor="start">Live</Label>
    </>
  );
}

function AiVariant({ animated }: { animated: boolean }) {
  const inputs = [
    { y: 30, label: "prompt", d: "M78 41C150 41 150 100 214 100" },
    { y: 89, label: "context", d: "M78 100H214" },
    { y: 148, label: "history", d: "M78 159C150 159 150 100 214 100" },
  ];
  return (
    <>
      {inputs.map((n, i) => (
        <g key={n.label}>
          <rect x="14" y={n.y} width="64" height="22" rx="5" fill="none" stroke={LINE} strokeWidth="1.25" />
          <Label x={46} y={n.y + 11.5}>{n.label}</Label>
          <path d={n.d} fill="none" stroke={LINE_SOFT} strokeWidth="1.25" />
          <motion.path
            d={n.d}
            pathLength={100}
            fill="none"
            stroke={SKY}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeDasharray="15 200"
            {...drive(animated, { strokeDashoffset: [15, -100] }, { strokeDashoffset: -50 }, {
              duration: 2.2,
              delay: i * 0.5,
              ease: "linear",
            })}
          />
        </g>
      ))}
      <circle cx="240" cy="100" r="40" fill={BLUE} fillOpacity="0.12" />
      <motion.circle
        cx="240"
        cy="100"
        r="26"
        fill={COBALT}
        stroke={SKY}
        strokeWidth="1.25"
        style={boxOrigin}
        {...drive(animated, { scale: [1, 1.06, 1] }, { scale: 1 }, {
          duration: 2.4,
          ease: "easeInOut",
        })}
      />
      <text
        x="240"
        y="100"
        textAnchor="middle"
        dominantBaseline="middle"
        fontFamily={MONO}
        fontSize={10}
        fontWeight={700}
        fill="#FFFFFF"
      >
        AI
      </text>
    </>
  );
}

function BackendVariant({ animated }: { animated: boolean }) {
  const cycle = { duration: 3.6, ease: "linear" as const };
  return (
    <>
      <rect x="10" y="73" width="70" height="34" rx="5" fill="none" stroke={LINE} strokeWidth="1.25" />
      <Label x={45} y={90.5}>Client</Label>
      <rect x="125" y="73" width="80" height="34" rx="5" fill={COBALT} fillOpacity="0.2" stroke={SKY} strokeWidth="1.25" />
      <Label x={165} y={90.5} fill="#E2E8F0">Django DRF</Label>

      <path d="M80 90H125M205 90H247" stroke={LINE} strokeWidth="1.25" fill="none" />
      <path d="M247 73V107C247 112 259 116 275 116C291 116 303 112 303 107V73" fill="none" stroke={SKY} strokeWidth="1.25" />
      <ellipse cx="275" cy="73" rx="28" ry="8" fill={COBALT} fillOpacity="0.2" stroke={SKY} strokeWidth="1.25" />
      <path d="M247 90C247 95 259 99 275 99C291 99 303 95 303 90" fill="none" stroke={LINE} strokeWidth="1" />
      <Label x={275} y={134}>PostgreSQL</Label>

      <motion.circle
        cx="80"
        cy="90"
        r="4"
        fill={SKY}
        initial={false}
        animate={
          animated ? { x: [0, 167, 167], opacity: [0, 1, 1, 0, 0] } : { x: 167, opacity: 0 }
        }
        transition={
          animated
            ? {
                x: { ...cycle, times: [0, 0.6, 1], repeat: Infinity },
                opacity: { ...cycle, times: [0, 0.05, 0.55, 0.6, 1], repeat: Infinity },
              }
            : { duration: 0 }
        }
      />

      <motion.g
        {...drive(animated, { opacity: [0, 0, 1, 1, 0] }, { opacity: 1 }, {
          ...cycle,
          times: [0, 0.6, 0.7, 0.95, 1],
        })}
      >
        <rect x="223" y="150" width="60" height="20" rx="10" fill={EMERALD} fillOpacity="0.15" stroke={EMERALD} strokeWidth="1" />
        <Label x={253} y={160.5} fill={EMERALD}>200 OK</Label>
      </motion.g>
    </>
  );
}

function DefaultVariant({
  animated,
  category,
}: {
  animated: boolean;
  category: string;
}) {
  const grid = [0, 1, 2, 3, 4, 5, 6, 7, 8]
    .map((i) => `M${i * 40} 0V200`)
    .join("") +
    [0, 1, 2, 3, 4, 5].map((i) => `M0 ${i * 40}H320`).join("");
  return (
    <>
      <path d={grid} stroke={LINE_SOFT} strokeWidth="1" fill="none" opacity="0.7" />
      <motion.circle
        cx="160"
        cy="100"
        r="30"
        fill="none"
        stroke={SKY}
        strokeWidth="1.25"
        style={boxOrigin}
        {...drive(animated, { scale: [1, 1.8], opacity: [0.5, 0] }, { scale: 1.4, opacity: 0.25 }, {
          duration: 2.2,
          ease: "easeOut",
        })}
      />
      <rect x="130" y="70" width="60" height="60" rx="12" fill={COBALT} fillOpacity="0.25" stroke={SKY} strokeWidth="1.25" />
      <text
        x="160"
        y="100"
        textAnchor="middle"
        dominantBaseline="middle"
        fontFamily={MONO}
        fontSize={20}
        fontWeight={700}
        fill="#FFFFFF"
      >
        {monogram(category)}
      </text>
    </>
  );
}

export function AnimatedProjectPreview({
  category,
  active = true,
  urlLabel = "devcore.studio",
}: {
  category: string;
  title: string;
  active?: boolean;
  urlLabel?: string;
}) {
  const reduce = useReducedMotion() ?? false;
  const animated = active && !reduce;
  const variant = pickVariant(category);

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 320 200"
      preserveAspectRatio="xMidYMid meet"
      className="h-auto max-h-[260px] w-full"
    >
      {variant === "web" && <WebVariant animated={animated} urlLabel={urlLabel} />}
      {variant === "ai" && <AiVariant animated={animated} />}
      {variant === "backend" && <BackendVariant animated={animated} />}
      {variant === "default" && (
        <DefaultVariant animated={animated} category={category} />
      )}
    </svg>
  );
}
