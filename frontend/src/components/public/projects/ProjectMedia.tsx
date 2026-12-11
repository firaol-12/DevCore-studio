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
          className="absolute inset-0 flex flex-col justify-between bg-[#0B1120] p-4"
          style={{
            backgroundImage:
              "linear-gradient(rgba(148,163,184,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.08) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        >
          <span className="w-fit rounded border border-slate-600 px-2 py-0.5 font-mono text-xs text-slate-300">
            {project.category}
          </span>
          <span className="truncate font-mono text-sm text-slate-400">
            {project.slug}
          </span>
        </div>
      )}
    </div>
  );
}
