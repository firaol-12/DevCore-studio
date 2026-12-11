import { cacheLife } from "next/cache";

import { getPublicProjectBySlug, getPublicTeam } from "@/lib/api-client";
import { resolveProjectMembers } from "@/lib/mock-data";
import type { Project, TeamMember } from "@/types/models";

/**
 * Cached so the page can resolve (and call notFound()) before the response
 * starts streaming, which keeps the HTTP status 404 for unknown/unpublished slugs.
 * Members come from getPublicTeam(), so emails are already stripped.
 */
export async function loadProjectDetail(
  slug: string,
): Promise<{ project: Project; involved: TeamMember[] } | null> {
  "use cache";
  cacheLife("minutes");

  const [project, members] = await Promise.all([
    getPublicProjectBySlug(slug),
    getPublicTeam(),
  ]);
  if (!project || project.is_published !== true) return null;
  return { project, involved: resolveProjectMembers(project, members) };
}
