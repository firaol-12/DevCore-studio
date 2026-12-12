"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";

import type { TeamMember } from "@/types/models";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TeamMemberCard } from "./TeamMemberCard";

interface Discipline {
  id: string;
  label: string;
  matchers: RegExp[];
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function keywords(list: string[]): RegExp[] {
  return list.map((k) => new RegExp(escapeRegExp(k), "i"));
}

const ALL_ID = "all";

const DISCIPLINES: Discipline[] = [
  { id: ALL_ID, label: "All Members", matchers: [] },
  {
    id: "frontend",
    label: "Frontend & UI/UX",
    matchers: keywords(["frontend", "react", "next.js", "ui/ux", "figma", "design"]),
  },
  {
    id: "flutter",
    label: "Flutter Mobile",
    matchers: keywords(["flutter", "dart", "mobile"]),
  },
  {
    id: "backend",
    label: "Backend & Full-Stack",
    matchers: keywords(["backend", "django", "postgresql", "full-stack", "api"]),
  },
  {
    id: "ai-ml",
    label: "AI & ML",
    matchers: [
      /\bai\b/i,
      /\bml\b/i,
      ...keywords(["machine learning", "llm", "chatbot"]),
    ],
  },
  {
    id: "security",
    label: "Cybersecurity",
    matchers: keywords(["security", "cybersecurity", "owasp", "hardening"]),
  },
];

function matchesDiscipline(member: TeamMember, discipline: Discipline): boolean {
  if (discipline.id === ALL_ID) return true;
  const haystack = [
    member.role,
    ...member.skills,
    ...member.tools,
    ...member.expertise,
  ]
    .join(" ")
    .toLowerCase();
  return discipline.matchers.some((re) => re.test(haystack));
}

const FOCUS_RING =
  "outline-none focus-visible:ring-2 focus-visible:ring-pub-accent focus-visible:ring-offset-2";

function chipClass(active: boolean): string {
  return cn(
    "inline-flex min-h-[36px] items-center justify-center whitespace-nowrap rounded-full border px-3.5 text-xs font-medium transition-colors",
    FOCUS_RING,
    active
      ? "border-cobalt bg-cobalt text-white"
      : "border-pub-line bg-pub-alt text-pub-muted hover:border-pub-line-hover hover:text-pub-fg",
  );
}

function matchesQuery(member: TeamMember, needle: string): boolean {
  if (needle === "") return true;
  return [
    member.full_name,
    member.role,
    member.short_bio,
    ...member.skills,
    ...member.tools,
    ...member.expertise,
  ].some((field) => field.toLowerCase().includes(needle));
}

export function TeamDirectory({ members }: { members: TeamMember[] }) {
  const [query, setQuery] = useState("");
  const [area, setArea] = useState<string>(ALL_ID);

  const active = useMemo(() => members.filter((m) => m.is_active), [members]);

  const needle = query.trim().toLowerCase();

  const selected =
    DISCIPLINES.find((d) => d.id === area) ?? DISCIPLINES[0];

  const results = useMemo(
    () =>
      active.filter(
        (m) =>
          matchesQuery(m, needle) &&
          matchesDiscipline(m, selected),
      ),
    [active, needle, selected],
  );

  function resetFilters() {
    setQuery("");
    setArea(ALL_ID);
  }

  if (active.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-pub-line-strong bg-pub-card px-6 py-16 text-center">
        <p className="text-pub-fg-2">Team profiles will appear here soon.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-4 rounded-xl border border-pub-line bg-pub-card p-4">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-pub-icon"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search team members"
            placeholder="Search team members by name, role, or skill..."
            className="h-11 border-pub-line-strong bg-pub-card pl-9 text-pub-fg placeholder:text-pub-muted focus-visible:border-pub-accent focus-visible:ring-pub-accent/30"
          />
        </div>

        <div
          role="group"
          aria-label="Filter by discipline"
          className="flex flex-wrap gap-2"
        >
          {DISCIPLINES.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={area === option.id}
              onClick={() => setArea(option.id)}
              className={chipClass(area === option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <p aria-live="polite" className="text-sm text-pub-muted">
        Showing {results.length} of {active.length} members
      </p>

      {results.length === 0 ? (
        <div className="rounded-xl border border-dashed border-pub-line-strong bg-pub-card px-6 py-16 text-center">
          <p className="text-pub-fg-2">
            No team members match your current filters.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={resetFilters}
            className="mt-4 h-11 border-pub-line-strong bg-pub-card px-4 text-pub-fg hover:bg-pub-alt"
          >
            Reset Filters
          </Button>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {results.map((member, i) => (
            <li key={member.id} className="flex">
              <div className="w-full">
                <TeamMemberCard member={member} index={i} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
