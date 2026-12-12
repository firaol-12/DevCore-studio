import { Suspense } from "react";
import { SettingsWorkspace } from "@/components/admin/settings/SettingsWorkspace";
import { Skeleton } from "@/components/ui/skeleton";

function SettingsPageFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-40 w-full rounded-xl" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-72 w-full rounded-xl" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
      <Skeleton className="h-60 w-full rounded-xl" />
    </div>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<SettingsPageFallback />}>
      <SettingsWorkspace />
    </Suspense>
  );
}
