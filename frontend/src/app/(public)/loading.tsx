import { Skeleton } from "@/components/ui/skeleton";

export default function PublicLoading() {
  return (
    <div role="status" aria-live="polite" className="container-page py-16">
      <span className="sr-only">Loading page</span>
      <Skeleton className="bg-pub-alt h-10 w-2/3 max-w-md" />
      <div className="mt-6 space-y-3">
        <Skeleton className="bg-pub-alt h-4 w-full max-w-2xl" />
        <Skeleton className="bg-pub-alt h-4 w-5/6 max-w-xl" />
      </div>
      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="bg-pub-alt h-56 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
