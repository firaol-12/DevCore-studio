import { Suspense } from "react";
import { ProfileWorkspace } from "@/components/admin/profile/ProfileWorkspace";
import { Skeleton } from "@/components/ui/skeleton";

function ProfilePageFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-80 rounded-lg" />
      <Skeleton className="h-32 w-full rounded-xl" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}

export default function AdminProfilePage() {
  return (
    <Suspense fallback={<ProfilePageFallback />}>
      <ProfileWorkspace />
    </Suspense>
  );
}
