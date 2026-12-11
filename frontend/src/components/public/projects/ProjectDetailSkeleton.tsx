import { Skeleton } from "@/components/ui/skeleton";

export function ProjectDetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading project">
      <section className="border-b border-slate-200 bg-slate-50 py-10 lg:py-14">
        <div className="container-page">
          <Skeleton className="h-5 w-56" />
          <Skeleton className="mt-6 h-5 w-40" />
          <Skeleton className="mt-4 h-12 w-3/4 max-w-xl" />
          <Skeleton className="mt-5 h-6 w-full max-w-3xl" />
          <Skeleton className="mt-8 h-11 w-40" />
        </div>
      </section>
      <section className="container-page py-10 lg:py-14">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
          <Skeleton className="h-80 self-start lg:col-span-4" />
        </div>
      </section>
    </div>
  );
}
