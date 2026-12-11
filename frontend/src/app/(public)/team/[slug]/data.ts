import { cacheLife } from "next/cache";

import { getPublicProjects, getPublicTeamMemberBySlug } from "@/lib/api-client";
import { resolveMemberProjects } from "@/lib/mock-data";
import type { Project, TeamMember } from "@/types/models";

/**
 * Cached so the page can resolve (and call notFound()) before the response
 * starts streaming, which keeps the HTTP status 404 for unknown/inactive slugs.
 * Email is stripped defensively; only published projects are returned.
 */
export async function loadMemberProfile(
  slug: string,
): Promise<{ member: TeamMember; projects: Project[] } | null> {
  "use cache";
  cacheLife("minutes");

  const [found, allProjects] = await Promise.all([
    getPublicTeamMemberBySlug(slug),
    getPublicProjects(),
  ]);
  if (!found || found.is_active !== true) return null;
  const member: TeamMember = { ...found };
  delete (member as { email?: string }).email;
  const projects = resolveMemberProjects(member, allProjects).filter(
    (p) => p.is_published === true,
  );
  return { member, projects };
}
