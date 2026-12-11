"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";

import type { TeamMember } from "@/types/models";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TeamMemberCard } from "./TeamMemberCard";

const ALL_MEMBERS = "All Members";
const MAX_AREAS = 8;

const FOCUS_RING =
  "outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2";

function chipClass(active: boolean): string {
  return cn(
    "inline-flex min-h-[36px] items-center justify-center whitespace-nowrap rounded-full border px-3.5 text-xs font-medium transition-colors",
    FOCUS_RING,
    active
      ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50",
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
  const [area, setArea] = useState<string>(ALL_MEMBERS);

  const active = useMemo(() => members.filter((m) => m.is_active), [members]);

  const areas = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of active) {
      for (const a of new Set(m.expertise)) {
        counts.set(a, (counts.get(a) ?? 0) + 1);
      }
    }
    let list = Array.from(counts.keys());
    if (list.length > MAX_AREAS) {
      list = list
        .sort(
          (a, b) =>
            (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a.localeCompare(b),
        )
        .slice(0, MAX_AREAS);
    }
    return list.sort((a, b) => a.localeCompare(b));
  }, [active]);

  const needle = query.trim().toLowerCase();

  const results = useMemo(
    () =>
      active.filter(
        (m) =>
          matchesQuery(m, needle) &&
          (area === ALL_MEMBERS || m.expertise.includes(area)),
      ),
    [active, needle, area],
  );

  function resetFilters() {
    setQuery("");
    setArea(ALL_MEMBERS);
  }

  if (active.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
        <p className="text-slate-600">Team profiles will appear here soon.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search team members"
            placeholder="Search team members by name, role, or skill..."
            className="h-11 border-slate-200 bg-white pl-9 text-slate-900 placeholder:text-slate-500 focus-visible:border-[#1D4ED8] focus-visible:ring-[#1D4ED8]/30"
          />
        </div>

        <div
          role="group"
          aria-label="Filter by expertise"
          className="flex flex-wrap gap-2"
        >
          {[ALL_MEMBERS, ...areas].map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={area === option}
              onClick={() => setArea(option)}
              className={chipClass(area === option)}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <p aria-live="polite" className="text-sm text-slate-600">
        Showing {results.length} of {active.length} members
      </p>

      {results.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <p className="text-slate-600">
            No team members match your current filters.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={resetFilters}
            className="mt-4 h-11 px-4"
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
