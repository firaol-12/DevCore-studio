import Link from "next/link";

import { getTechOverflow } from "@/components/public/projects/project-utils";
import type { TeamMember } from "@/types/models";
import { MemberAvatar } from "./MemberAvatar";
import { MemberSocialLinks } from "./MemberSocialLinks";

const MAX_SKILLS = 5;

const PILL_CLASS =
  "rounded border border-ah-frost/50 bg-ah-ice px-2 py-0.5 font-mono text-xs text-ah-marine";

export function TeamMemberCard({
  member,
  index,
}: {
  member: TeamMember;
  index: number;
}) {
  const { visible, overflow } = getTechOverflow(member.skills, MAX_SKILLS);

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-ah-frost/50 bg-white p-6 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-ah-muted/60 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="flex items-center gap-4">
        <MemberAvatar member={member} size="md" index={index} seed={member.id} />
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-ah-midnight">
            {member.full_name}
          </h3>
          <p className="text-sm font-medium text-ah-marine">{member.role}</p>
        </div>
      </div>

      <p className="mt-4 line-clamp-4 text-sm text-ah-marine">
        {member.short_bio}
      </p>

      {visible.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Skills">
          {visible.map((skill) => (
            <li key={skill} className={PILL_CLASS}>
              {skill}
            </li>
          ))}
          {overflow > 0 && (
            <li className={PILL_CLASS}>
              <span aria-hidden="true">+{overflow}</span>
              <span className="sr-only">and {overflow} more</span>
            </li>
          )}
        </ul>
      )}

      <div className="mt-auto flex items-center justify-between border-t border-ah-frost/50 pt-4">
        <MemberSocialLinks member={member} variant="icons" />
        <Link
          href={`/team/${member.slug}`}
          className="inline-flex min-h-[44px] items-center rounded-md text-sm font-semibold text-ah-midnight outline-none transition-colors hover:text-cobalt focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2"
        >
          <span aria-hidden="true">View Full Profile →</span>
          <span className="sr-only">View Full Profile: {member.full_name}</span>
        </Link>
      </div>
    </article>
  );
}
