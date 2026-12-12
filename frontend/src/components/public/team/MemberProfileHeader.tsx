import Link from "next/link";

import type { TeamMember } from "@/types/models";
import { MemberAvatar } from "./MemberAvatar";
import { MemberSocialLinks } from "./MemberSocialLinks";

const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2";

export function MemberProfileHeader({ member }: { member: TeamMember }) {
  return (
    <section className="border-b border-ah-frost/50 bg-ah-ice py-10 lg:py-14">
      <div className="container-page">
        <Link
          href="/team"
          className={`inline-flex min-h-[44px] items-center rounded-md text-sm font-medium text-ah-muted-text transition-colors hover:text-ah-midnight ${FOCUS}`}
        >
          <span aria-hidden="true" className="mr-1">
            ←
          </span>
          Back to Our Team
        </Link>

        <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-8">
          <MemberAvatar member={member} size="xl" index={0} seed={member.id} />
          <div className="min-w-0">
            <h1 className="text-3xl font-bold tracking-tight text-ah-midnight sm:text-4xl lg:text-5xl">
              {member.full_name}
            </h1>
            <p className="mt-2 text-lg font-medium text-ah-marine">
              {member.role}
            </p>
            <p className="mt-4 max-w-3xl text-lg text-ah-marine">
              {member.short_bio}
            </p>
            <MemberSocialLinks
              member={member}
              variant="buttons"
              className="mt-6"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
