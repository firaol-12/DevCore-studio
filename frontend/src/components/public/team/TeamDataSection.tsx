import { getPublicTeam } from "@/lib/api-client";
import type { TeamMember } from "@/types/models";
import { TeamDirectory } from "./TeamDirectory";

// Privacy defense in depth: never pass email to the client component.
function withoutEmail(member: TeamMember): TeamMember {
  const copy: TeamMember = { ...member };
  delete copy.email;
  return copy;
}

// Dynamic streaming (no "use cache"): the Suspense boundary in page.tsx keeps the static shell prerenderable.
export async function TeamDataSection() {
  let active: TeamMember[] | null = null;
  try {
    const members = await getPublicTeam();
    active = members.filter((m) => m.is_active === true).map(withoutEmail);
  } catch {
    active = null;
  }

  return (
    <div className="container-page py-12 lg:py-16">
      {active ? (
        <TeamDirectory members={active} />
      ) : (
        <div
          role="alert"
          className="rounded-2xl border border-ah-frost/50 bg-white p-8 text-center"
        >
          <p className="text-base text-ah-marine">
            Team profiles are temporarily unavailable. Please try again shortly.
          </p>
        </div>
      )}
    </div>
  );
}
