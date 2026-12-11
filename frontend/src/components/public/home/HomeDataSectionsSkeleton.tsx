import { Skeleton } from "@/components/ui/skeleton";

function CardGridSkeleton({ count, tall }: { count: number; tall?: boolean }) {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton
          key={i}
          className={tall ? "h-[26rem] rounded-xl" : "h-64 rounded-xl"}
        />
      ))}
    </div>
  );
}

function HeaderSkeleton() {
  return (
    <div className="mb-10 space-y-3">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-9 w-72 max-w-full" />
    </div>
  );
}

export function HomeDataSectionsSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading projects and team</span>
      <section className="border-y border-slate-200 bg-slate-50 py-20">
        <div className="container-page">
          <HeaderSkeleton />
          <CardGridSkeleton count={3} tall />
        </div>
      </section>
      <section className="bg-white py-20">
        <div className="container-page">
          <HeaderSkeleton />
          <CardGridSkeleton count={3} />
        </div>
      </section>
    </div>
  );
}
