import { Skeleton } from "@/components/ui/skeleton";

export function HomeDataSectionsSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading</span>

      <section className="border-y border-slate-200 bg-[#F8FAFC] py-20">
        <div className="container-page grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-9 w-64 max-w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-10 w-40 rounded-full" />
          </div>
          <div className="lg:col-span-8">
            <Skeleton className="h-80 rounded-2xl bg-slate-300/60" />
          </div>
        </div>
      </section>

      <section className="bg-white py-20 lg:py-24">
        <div className="container-page">
          <div className="space-y-3">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-9 w-56 max-w-full" />
          </div>
          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-72 rounded-2xl" />
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#0B1120] py-20">
        <div className="container-page grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <Skeleton className="h-4 w-24 bg-slate-700" />
            <Skeleton className="h-9 w-full bg-slate-700" />
            <Skeleton className="h-9 w-3/4 bg-slate-700" />
            <Skeleton className="h-4 w-5/6 bg-slate-700" />
          </div>
          <div className="lg:col-span-7">
            <Skeleton className="h-96 rounded-2xl bg-white" />
          </div>
        </div>
      </section>
    </div>
  );
}
