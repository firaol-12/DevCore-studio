import { Skeleton } from "@/components/ui/skeleton";

export function ServicesShowcaseSkeleton() {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Loading services</span>

      {/* Small screens: pill row + panel */}
      <div className="flex gap-2 overflow-hidden lg:hidden" aria-hidden="true">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="bg-pub-alt h-9 w-28 shrink-0 rounded-full" />
        ))}
      </div>

      <div
        className="mt-6 grid grid-cols-1 gap-8 lg:mt-0 lg:grid-cols-12"
        aria-hidden="true"
      >
        <div className="hidden space-y-3 lg:col-span-4 lg:block">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="bg-pub-alt h-14 w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="bg-pub-alt h-96 w-full rounded-2xl lg:col-span-8" />
      </div>
    </div>
  );
}
