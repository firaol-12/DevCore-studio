import Link from "next/link";

import type { TeamMember } from "@/types/models";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const LABEL = "text-xs font-semibold uppercase tracking-wide text-ah-muted-text";

const PILL =
  "rounded-md border border-ah-frost/50 bg-ah-ice px-2 py-1 font-mono text-xs text-ah-marine";

export function MemberSidebar({ member }: { member: TeamMember }) {
  const hasAny =
    member.skills.length > 0 ||
    member.tools.length > 0 ||
    member.expertise.length > 0;

  return (
    <div className="space-y-6">
      {hasAny && (
        <div className="space-y-6 rounded-2xl border border-ah-frost/50 bg-white p-6">
          {member.skills.length > 0 && (
            <section aria-labelledby="member-skills-heading" className="space-y-3">
              <h2 id="member-skills-heading" className={LABEL}>
                Technical Skills
              </h2>
              <ul className="flex flex-wrap gap-2">
                {member.skills.map((s, i) => (
                  <li key={`${i}-${s}`} className={PILL}>
                    {s}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {member.tools.length > 0 && (
            <section aria-labelledby="member-tools-heading" className="space-y-3">
              <h2 id="member-tools-heading" className={LABEL}>
                Tools &amp; Ecosystem
              </h2>
              <ul className="flex flex-wrap gap-2">
                {member.tools.map((t, i) => (
                  <li key={`${i}-${t}`} className={PILL}>
                    {t}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {member.expertise.length > 0 && (
            <section
              aria-labelledby="member-expertise-heading"
              className="space-y-3"
            >
              <h2 id="member-expertise-heading" className={LABEL}>
                Areas of Expertise
              </h2>
              <ul className="flex flex-wrap gap-2">
                {member.expertise.map((e, i) => (
                  <li key={`${i}-${e}`}>
                    <Badge className="h-auto bg-ah-ice py-1 text-ah-marine">
                      {e}
                    </Badge>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      <section
        aria-labelledby="member-cta-heading"
        className="rounded-2xl border border-ah-frost/20 bg-ah-midnight p-6 text-white"
      >
        <h2 id="member-cta-heading" className="text-lg font-semibold">
          Have a project in mind? Talk to our team
        </h2>
        <Button
          asChild
          className="mt-4 h-11 rounded-full bg-cobalt px-6 font-semibold text-white outline-none transition-colors hover:bg-cobalt-hover focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2 focus-visible:ring-offset-ah-midnight"
        >
          <Link href="/contact">Contact Us</Link>
        </Button>
      </section>
    </div>
  );
}
