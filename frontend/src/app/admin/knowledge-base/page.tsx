import { Suspense } from "react";
import { KnowledgeBaseWorkspace } from "@/components/admin/knowledge-base/KnowledgeBaseWorkspace";
import { Skeleton } from "@/components/ui/skeleton";

function KnowledgeBasePageFallback() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-32 w-full rounded-xl" />
      <Skeleton className="h-48 w-full rounded-xl" />
      <Skeleton className="h-72 w-full rounded-xl" />
    </div>
  );
}

export default function AdminKnowledgeBasePage() {
  return (
    <Suspense fallback={<KnowledgeBasePageFallback />}>
      <KnowledgeBaseWorkspace />
    </Suspense>
  );
}
