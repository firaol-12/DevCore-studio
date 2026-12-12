import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import type { TeamMember } from "@/types/models";

import { StaggerGroup, StaggerItem } from "./motion";

const AVATAR_RING =
  "ring-0 ring-cobalt/0 transition-shadow duration-200 group-hover:ring-4 group-hover:ring-cobalt/20";

const FOCUS_RING =
  "outline-none focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2";

const ARROW =
  "inline-block transition-transform duration-200 group-hover/link:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover/link:translate-x-0";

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
        className={`size-16 rounded-full object-cover ${AVATAR_RING}`}
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      className={`flex size-16 items-center justify-center rounded-full text-lg font-semibold text-white ${AVATAR_RING} ${
        index % 2 === 0 ? "bg-cobalt" : "bg-ah-midnight"
      }`}
    >
      {getInitials(member.full_name)}
    </div>
  );
}

export function TeamPreviewSection({ members }: { members: TeamMember[] }) {
  const activeMembers = (members ?? []).filter((m) => m.is_active === true);

  return (
    <section className="bg-white py-20 lg:py-24">
      <div className="container-page">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-ah-muted-text">
              THE PEOPLE BEHIND THE CODE
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-ah-midnight sm:text-4xl">
              Meet our team.
            </h2>
          </div>
          <Link
            href="/team"
            className={`group/link rounded-md text-sm font-semibold text-ah-midnight hover:text-cobalt ${FOCUS_RING}`}
          >
            View Full Team{" "}
            <span aria-hidden="true" className={ARROW}>
              →
            </span>
          </Link>
        </div>

        {activeMembers.length === 0 ? (
          <p className="mt-12 rounded-xl border border-dashed border-ah-frost/50 p-10 text-center text-ah-marine">
            Team profiles will appear here soon.
          </p>
        ) : (
          <StaggerGroup
            as="ul"
            stagger={0.08}
            className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
          >
            {activeMembers.map((member, index) => (
              <StaggerItem as="li" key={member.id} className="flex">
                <article className="group flex w-full flex-col rounded-2xl border border-ah-frost/50 bg-white p-6 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-ah-muted/60 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                  <Avatar member={member} index={index} />
                  <h3 className="mt-4 font-semibold text-ah-midnight">
                    {member.full_name}
                  </h3>
                  <p className="text-sm font-medium text-ah-marine">{member.role}</p>
                  <p className="mt-3 line-clamp-3 text-sm text-ah-marine">
                    {member.short_bio}
                  </p>
                  {member.skills.length > 0 && (
                    <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Top skills">
                      {member.skills.slice(0, 3).map((skill) => (
                        <li key={skill}>
                          <Badge
                            variant="outline"
                            className="border-ah-frost/50 font-mono text-xs text-ah-marine"
                          >
                            {skill}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                  <Link
                    href={`/team/${member.slug}`}
                    className={`group/link mt-auto inline-block self-start rounded-md pt-5 text-sm font-semibold text-ah-midnight hover:text-cobalt ${FOCUS_RING}`}
                  >
                    View Profile{" "}
                    <span aria-hidden="true" className={ARROW}>
                      →
                    </span>
                    <span className="sr-only"> for {member.full_name}</span>
                  </Link>
                </article>
              </StaggerItem>
            ))}
          </StaggerGroup>
        )}
      </div>
    </section>
  );
}
