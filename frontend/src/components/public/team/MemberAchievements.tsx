import { Award } from "lucide-react";

import type { TeamMember } from "@/types/models";

export function MemberAchievements({ member }: { member: TeamMember }) {
  if (member.achievements.length === 0) return null;

  return (
    <section
      aria-labelledby="member-achievements-heading"
      className="rounded-2xl border border-ah-frost/50 bg-white p-6 sm:p-8"
    >
      <h2
        id="member-achievements-heading"
        className="text-2xl font-bold tracking-tight text-ah-midnight"
      >
        Achievements &amp; Highlights
      </h2>
      <ul className="mt-5 space-y-3">
        {member.achievements.map((item, i) => (
          <li key={`${i}-${item}`} className="flex gap-3 text-ah-marine">
            <Award
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-ah-marine"
            />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
