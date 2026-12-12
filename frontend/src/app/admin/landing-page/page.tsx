import { Suspense } from "react";
import { LandingPageWorkspace } from "@/components/admin/landing-page/LandingPageWorkspace";
import { Skeleton } from "@/components/ui/skeleton";

function LandingPageFallback() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-20 w-full rounded-xl" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-72 w-full rounded-xl" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    </div>
  );
}

export default function AdminLandingPageManagement() {
  return (
    <Suspense fallback={<LandingPageFallback />}>
      <LandingPageWorkspace />
    </Suspense>
  );
}
