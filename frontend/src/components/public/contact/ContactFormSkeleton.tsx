import { Skeleton } from "@/components/ui/skeleton";

function Field() {
  return (
    <div className="space-y-2">
      <Skeleton className="h-4 w-24 bg-pub-alt" />
      <Skeleton className="h-10 w-full bg-pub-alt" />
    </div>
  );
}

export function ContactFormSkeleton() {
  return (
    <div role="status" className="space-y-6">
      <span className="sr-only">Loading contact form</span>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field />
        <Field />
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field />
        <Field />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-20 bg-pub-alt" />
        <Skeleton className="h-40 w-full bg-pub-alt" />
      </div>
      <Skeleton className="h-11 w-full bg-pub-alt sm:w-36" />
    </div>
  );
}
