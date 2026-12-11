import { getPublicProjects, getPublicTeam } from "@/lib/api-client";
import { BottomCtaSection } from "./BottomCtaSection";
import { FeaturedProjectsSection } from "./FeaturedProjectsSection";
import { TeamPreviewSection } from "./TeamPreviewSection";

// Dynamic streaming (no "use cache"): live API data stays fresh, and the Suspense boundary in page.tsx keeps the static shell prerenderable.
export async function HomeDataSections() {
  const [projects, members] = await Promise.all([
    getPublicProjects(),
    getPublicTeam(),
  ]);

  return (
    <>
      <FeaturedProjectsSection projects={projects} />
      <TeamPreviewSection members={members} />
      <BottomCtaSection />
    </>
  );
}
