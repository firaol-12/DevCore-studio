import { getPublicProjects } from "@/lib/api-client";
import type { Project } from "@/types/models";
import { ProjectsDirectory } from "./ProjectsDirectory";

// Dynamic streaming (no "use cache"): the Suspense boundary in page.tsx keeps the static shell prerenderable.
export async function ProjectsDataSection() {
  let published: Project[] | null = null;
  try {
    const projects = await getPublicProjects();
    published = projects.filter((p) => p.is_published === true);
  } catch {
    published = null;
  }

  return (
    <div className="container-page py-12 lg:py-16">
      {published ? (
        <ProjectsDirectory projects={published} />
      ) : (
        <div
          role="alert"
          className="rounded-2xl border border-ah-frost/50 bg-white p-8 text-center"
        >
          <p className="text-base text-ah-marine">
            Projects are temporarily unavailable. Please try again shortly.
          </p>
        </div>
      )}
    </div>
  );
}
