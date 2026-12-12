import { Skeleton } from "@/components/ui/skeleton";

export function MemberProfileSkeleton() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading profile</span>

      <section className="border-b border-pub-line bg-pub-alt py-10 lg:py-14">
        <div className="container-page">
          <Skeleton className="bg-pub-card/70 h-6 w-40" />
          <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-8">
            <Skeleton className="bg-pub-card/70 size-32 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-4">
              <Skeleton className="bg-pub-card/70 h-10 w-3/4 max-w-md" />
              <Skeleton className="bg-pub-card/70 h-6 w-48" />
              <Skeleton className="bg-pub-card/70 h-5 w-full max-w-3xl" />
              <Skeleton className="bg-pub-card/70 h-5 w-2/3 max-w-2xl" />
              <div className="flex gap-2 pt-2">
                <Skeleton className="bg-pub-card/70 h-11 w-28" />
                <Skeleton className="bg-pub-card/70 h-11 w-28" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container-page grid grid-cols-1 gap-8 py-10 lg:grid-cols-12 lg:py-14">
        <div className="space-y-8 lg:col-span-8">
          <Skeleton className="bg-pub-alt h-56 w-full rounded-2xl" />
          <Skeleton className="bg-pub-alt h-40 w-full rounded-2xl" />
          <Skeleton className="bg-pub-alt h-56 w-full rounded-2xl" />
        </div>
        <div className="space-y-6 lg:col-span-4">
          <Skeleton className="bg-pub-alt h-72 w-full rounded-2xl" />
          <Skeleton className="bg-pub-alt h-40 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
