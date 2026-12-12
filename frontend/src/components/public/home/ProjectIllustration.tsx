import type { ReactNode } from "react";

type Variant = "web" | "ai" | "backend" | "design" | "generic";

function pickVariant(category: string): Variant {
  const c = category.toLowerCase();
  if (c.includes("web") || c.includes("platform")) return "web";
  if (/\bai\b/.test(c) || c.includes("chat") || c.includes("llm")) return "ai";
  if (c.includes("backend") || c.includes("api") || c.includes("data")) {
    return "backend";
  }
  if (c.includes("ui") || c.includes("ux") || c.includes("design")) {
    return "design";
  }
  return "generic";
}

const LINE = "#475569";
const LINE_SOFT = "#334155";
const COBALT = "#1D4ED8";
const BLUE = "#60A5FA";

function WebArt(): ReactNode {
  return (
    <g fill="none" strokeWidth="1.25">
      <rect x="40" y="25" width="320" height="175" rx="6" stroke={LINE} />
      <path d="M40 49H360" stroke={LINE} />
      <circle cx="56" cy="37" r="3.5" stroke={LINE} />
      <circle cx="68" cy="37" r="3.5" stroke={LINE} />
      <circle cx="80" cy="37" r="3.5" stroke={BLUE} />
      <rect x="100" y="31" width="180" height="12" rx="6" stroke={LINE_SOFT} />
      <path d="M40 73H360" stroke={LINE_SOFT} />
      <rect x="54" y="57" width="36" height="8" rx="2" fill={COBALT} fillOpacity="0.5" stroke={BLUE} />
      <path d="M250 61H270M284 61H304M318 61H342" stroke={LINE} />
      <rect x="54" y="85" width="292" height="50" rx="4" fill={COBALT} fillOpacity="0.12" stroke={BLUE} />
      <path d="M70 102H170M70 114H130" stroke={BLUE} />
      <rect x="260" y="98" width="70" height="24" rx="12" stroke={BLUE} />
      <rect x="54" y="147" width="88" height="40" rx="4" stroke={LINE} />
      <rect x="156" y="147" width="88" height="40" rx="4" stroke={LINE} />
      <rect x="258" y="147" width="88" height="40" rx="4" stroke={LINE} />
      <path d="M64 160H110M64 172H96M166 160H212M166 172H196M268 160H314M268 172H300" stroke={LINE_SOFT} />
    </g>
  );
}

function AiArt(): ReactNode {
  return (
    <g fill="none" strokeWidth="1.25">
      <path
        d="M110 80L200 60L290 90M110 80L150 150M200 60L150 150M200 60L250 150M290 90L250 150M150 150L250 150"
        stroke={LINE}
      />
      <circle cx="110" cy="80" r="10" stroke={BLUE} />
      <circle cx="200" cy="60" r="14" fill={COBALT} fillOpacity="0.3" stroke={BLUE} />
      <circle cx="290" cy="90" r="10" stroke={BLUE} />
      <circle cx="150" cy="150" r="10" stroke={LINE} />
      <circle cx="250" cy="150" r="10" stroke={LINE} />
      <circle cx="200" cy="60" r="4" fill={BLUE} stroke="none" />
      <rect x="40" y="26" width="76" height="28" rx="8" stroke={BLUE} />
      <path d="M52 36H98M52 44H80" stroke={BLUE} />
      <path d="M60 54L56 62L68 54" stroke={BLUE} />
      <rect x="284" y="156" width="80" height="30" rx="8" fill={COBALT} fillOpacity="0.15" stroke={LINE} />
      <path d="M296 166H340M296 175H322" stroke={LINE} />
      <path d="M350 186L356 194L342 186" stroke={LINE} />
    </g>
  );
}

function BackendArt(): ReactNode {
  return (
    <g fill="none" strokeWidth="1.25">
      <rect x="30" y="45" width="90" height="24" rx="4" stroke={BLUE} />
      <rect x="30" y="100" width="90" height="24" rx="4" stroke={LINE} />
      <rect x="30" y="155" width="90" height="24" rx="4" stroke={LINE} />
      <path d="M42 57H70M42 112H64M42 167H76" stroke={LINE_SOFT} />
      <rect x="86" y="53" width="26" height="8" rx="2" fill={COBALT} fillOpacity="0.5" stroke="none" />
      <path d="M120 57H170M120 112H170M120 167H170" stroke={LINE} />
      <path d="M164 53L170 57L164 61M164 108L170 112L164 116M164 163L170 167L164 171" stroke={LINE} />
      <rect x="170" y="85" width="64" height="55" rx="6" fill={COBALT} fillOpacity="0.12" stroke={BLUE} />
      <path d="M182 104H222M182 114H210M182 124H218" stroke={BLUE} />
      <path d="M234 112H280" stroke={BLUE} />
      <path d="M274 108L280 112L274 116" stroke={BLUE} />
      <path d="M280 80V150" stroke="none" />
      <ellipse cx="320" cy="82" rx="38" ry="12" fill={COBALT} fillOpacity="0.15" stroke={BLUE} />
      <path d="M282 82V142C282 149 299 154 320 154C341 154 358 149 358 142V82" stroke={BLUE} />
      <path d="M282 102C282 109 299 114 320 114C341 114 358 109 358 102M282 122C282 129 299 134 320 134C341 134 358 129 358 122" stroke={LINE} />
    </g>
  );
}

function DesignArt(): ReactNode {
  return (
    <g fill="none" strokeWidth="1.25">
      <rect x="30" y="30" width="110" height="70" rx="6" stroke={LINE} />
      <rect x="42" y="42" width="40" height="8" rx="2" fill={COBALT} fillOpacity="0.5" stroke="none" />
      <path d="M42 64H126M42 74H108" stroke={LINE_SOFT} />
      <rect x="42" y="82" width="36" height="10" rx="5" stroke={BLUE} />
      <rect x="150" y="30" width="110" height="70" rx="6" stroke={LINE} />
      <circle cx="175" cy="55" r="14" stroke={BLUE} />
      <path d="M198 48H246M198 60H230" stroke={LINE_SOFT} />
      <rect x="270" y="30" width="100" height="70" rx="6" stroke={LINE} />
      <rect x="282" y="42" width="76" height="12" rx="3" stroke={LINE_SOFT} />
      <rect x="282" y="62" width="76" height="12" rx="3" stroke={BLUE} />
      <rect x="282" y="82" width="30" height="10" rx="3" fill={COBALT} fillOpacity="0.5" stroke="none" />
      <path d="M30 130H70M30 148H100M30 162H80M30 176H130" stroke={LINE} />
      <path d="M30 130H70" stroke={BLUE} strokeWidth="2" />
      <rect x="200" y="125" width="34" height="34" rx="6" fill={COBALT} fillOpacity="0.8" stroke="none" />
      <rect x="244" y="125" width="34" height="34" rx="6" fill={BLUE} fillOpacity="0.5" stroke="none" />
      <rect x="288" y="125" width="34" height="34" rx="6" fill="#64748B" fillOpacity="0.4" stroke="none" />
      <rect x="332" y="125" width="34" height="34" rx="6" stroke={LINE} />
      <path d="M200 176H366" stroke={LINE_SOFT} />
    </g>
  );
}

function GenericArt(): ReactNode {
  const cells: ReactNode[] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 6; c++) {
      const accent = (r === 0 && c === 1) || (r === 2 && c === 4) || (r === 3 && c === 2);
      cells.push(
        <rect
          key={`${r}-${c}`}
          x={50 + c * 55}
          y={28 + r * 46}
          width="40"
          height="34"
          rx="3"
          stroke={accent ? BLUE : LINE_SOFT}
          fill={accent ? COBALT : "none"}
          fillOpacity={accent ? 0.35 : undefined}
        />,
      );
    }
  }
  return (
    <g fill="none" strokeWidth="1.25">
      {cells}
    </g>
  );
}

export function ProjectIllustration({
  category,
  className,
}: {
  category: string;
  className?: string;
}) {
  const variant = pickVariant(category);
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 400 225"
      preserveAspectRatio="xMidYMid slice"
      className={className ?? "h-full w-full"}
    >
      {variant === "web" && <WebArt />}
      {variant === "ai" && <AiArt />}
      {variant === "backend" && <BackendArt />}
      {variant === "design" && <DesignArt />}
      {variant === "generic" && <GenericArt />}
    </svg>
  );
}
