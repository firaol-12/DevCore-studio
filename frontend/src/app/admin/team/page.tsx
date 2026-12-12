import { Suspense } from "react";
import { TeamDirectory } from "@/components/admin/team/TeamDirectory";
import { Skeleton } from "@/components/ui/skeleton";

function TeamPageFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-32 w-full rounded-xl" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Skeleton className="h-52 w-full rounded-xl" />
        <Skeleton className="h-52 w-full rounded-xl" />
        <Skeleton className="h-52 w-full rounded-xl" />
      </div>
    </div>
  );
}

export default function AdminTeamPage() {
  return (
    <Suspense fallback={<TeamPageFallback />}>
      <TeamDirectory />
    </Suspense>
  );
}
