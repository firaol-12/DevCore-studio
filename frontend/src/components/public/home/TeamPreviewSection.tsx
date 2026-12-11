import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import type { TeamMember } from "@/types/models";

const FOCUS_RING =
  "outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2";

/** Derives up to two uppercase initials from a full name. Safe for empty input. */
export function getInitials(fullName: string | null | undefined): string {
  const parts = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = Array.from(parts[0])[0] ?? "";
  const last = parts.length > 1 ? (Array.from(parts[parts.length - 1])[0] ?? "") : "";
  return (first + last).toUpperCase() || "?";
}

function Avatar({ member, index }: { member: TeamMember; index: number }) {
  if (member.avatar_url) {
    return (
      <Image
        src={member.avatar_url}
        alt={member.full_name}
        width={64}
        height={64}
        className="size-16 rounded-full object-cover"
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      className={`flex size-16 items-center justify-center rounded-full text-lg font-semibold text-white ${
        index % 2 === 0 ? "bg-[#1D4ED8]" : "bg-[#0F172A]"
      }`}
    >
      {getInitials(member.full_name)}
    </div>
  );
}

export function TeamPreviewSection({ members }: { members: TeamMember[] }) {
  const activeMembers = (members ?? []).filter((m) => m.is_active === true);

  return (
    <section className="bg-white py-20">
      <div className="container-page">
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-[#1D4ED8]">
              The People Behind the Code
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              Meet Our Team
            </h2>
          </div>
          <Link
            href="/team"
            className={`rounded-md text-sm font-medium text-[#1D4ED8] hover:text-[#1E40AF] ${FOCUS_RING}`}
          >
            View Full Team →
          </Link>
        </div>

        {activeMembers.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 p-10 text-center text-slate-600">
            Team profiles will appear here soon.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {activeMembers.map((member, index) => (
              <article
                key={member.id}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-slate-300"
              >
                <Avatar member={member} index={index} />
                <h3 className="mt-4 text-lg font-semibold text-slate-900">
                  {member.full_name}
                </h3>
                <p className="text-sm text-slate-600">{member.role}</p>
                <p className="mt-3 line-clamp-3 text-sm text-slate-600">
                  {member.short_bio}
                </p>
                {member.skills.length > 0 && (
                  <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Top skills">
                    {member.skills.slice(0, 3).map((skill) => (
                      <li key={skill}>
                        <Badge
                          variant="outline"
                          className="border-slate-200 font-mono text-xs text-slate-700"
                        >
                          {skill}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
                <Link
                  href={`/team/${member.slug}`}
                  className={`mt-auto inline-block self-start rounded-md pt-5 text-sm font-medium text-[#1D4ED8] hover:text-[#1E40AF] ${FOCUS_RING}`}
                >
                  View Profile →
                  <span className="sr-only"> for {member.full_name}</span>
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
