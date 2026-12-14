import { CheckCircle2 } from "lucide-react";

import type { TeamMember } from "@/types/models";

export function MemberResponsibilities({ member }: { member: TeamMember }) {
  if (member.responsibilities.length === 0) return null;

  return (
    <section
      aria-labelledby="member-responsibilities-heading"
      className="rounded-2xl border border-pub-line bg-pub-card p-6 sm:p-8"
    >
      <h2
        id="member-responsibilities-heading"
        className="text-2xl font-bold tracking-tight text-pub-fg"
      >
        Main Responsibilities
      </h2>
      <ul className="mt-5 space-y-3">
        {member.responsibilities.map((item, i) => (
          <li key={`${i}-${item}`} className="flex gap-3 text-pub-fg-2">
            <CheckCircle2
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-pub-fg-2"
            />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
