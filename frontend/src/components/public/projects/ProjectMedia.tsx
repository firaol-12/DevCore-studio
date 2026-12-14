import Image from "next/image";

import type { Project } from "@/types/models";
import { cn } from "@/lib/utils";

export function ProjectMedia({
  project,
  className,
  sizes,
  priority,
}: {
  project: Pick<Project, "title" | "slug" | "category" | "thumbnail_url">;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  return (
    <div className={cn("relative aspect-video overflow-hidden", className)}>
      {project.thumbnail_url ? (
        <Image
          src={project.thumbnail_url}
          alt={project.title}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex flex-col justify-between bg-ah-midnight p-4"
          style={{
            backgroundImage:
              "linear-gradient(rgba(169,189,201,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(169,189,201,0.08) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        >
          <span className="w-fit rounded border border-ah-frost/40 px-2 py-0.5 font-mono text-xs text-ah-frost">
            {project.category}
          </span>
          <span className="truncate font-mono text-sm text-ah-frost">
            {project.slug}
          </span>
        </div>
      )}
    </div>
  );
}
