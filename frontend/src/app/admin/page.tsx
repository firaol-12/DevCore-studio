import { Suspense } from "react";
import { OverviewDashboard } from "@/components/admin/overview/OverviewDashboard";
import { Skeleton } from "@/components/ui/skeleton";

function OverviewPageFallback() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
      </div>
      <div className="grid gap-6 xl:grid-cols-12">
        <Skeleton className="h-96 w-full rounded-xl xl:col-span-5" />
        <Skeleton className="h-96 w-full rounded-xl xl:col-span-7" />
      </div>
    </div>
  );
}

export default function AdminOverviewPage() {
  return (
    <Suspense fallback={<OverviewPageFallback />}>
      <OverviewDashboard />
    </Suspense>
  );
}
