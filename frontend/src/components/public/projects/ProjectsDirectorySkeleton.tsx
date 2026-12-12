import { Skeleton } from "@/components/ui/skeleton";

export function ProjectsDirectorySkeleton() {
  return (
    <div role="status" className="container-page py-12 lg:py-16">
      <span className="sr-only">Loading projects</span>
      <div className="rounded-2xl border border-pub-line bg-pub-card p-4 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row">
          <Skeleton className="bg-pub-alt h-10 w-full sm:max-w-sm" />
          <Skeleton className="bg-pub-alt h-10 w-full sm:w-48" />
          <Skeleton className="bg-pub-alt h-10 w-full sm:w-48" />
        </div>
      </div>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-pub-line bg-pub-card p-6"
          >
            <Skeleton className="bg-pub-alt h-40 w-full rounded-xl" />
            <Skeleton className="bg-pub-alt mt-5 h-6 w-3/4" />
            <Skeleton className="bg-pub-alt mt-3 h-4 w-full" />
            <Skeleton className="bg-pub-alt mt-2 h-4 w-5/6" />
            <div className="mt-5 flex gap-2">
              <Skeleton className="bg-pub-alt h-6 w-16 rounded-full" />
              <Skeleton className="bg-pub-alt h-6 w-16 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
