import type { ProjectStatus } from "@/types/models";
import { cn } from "@/lib/utils";

export function ProjectStatusBadge({
  status,
  className,
}: {
  status: ProjectStatus;
  className?: string;
}) {
  const completed = status === "Completed";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        completed
          ? "bg-status-completed-soft text-status-completed-text"
          : "bg-status-ongoing-soft text-status-ongoing-text",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 rounded-full",
          completed ? "bg-status-completed" : "bg-status-ongoing",
        )}
      />
      {status}
    </span>
  );
}
