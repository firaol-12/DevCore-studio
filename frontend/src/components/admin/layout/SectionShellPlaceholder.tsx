import type { LucideIcon } from "lucide-react";

interface SectionShellPlaceholderProps {
  title: string;
  description: string;
  icon: LucideIcon;
}

export function SectionShellPlaceholder({
  title,
  description,
  icon: Icon,
}: SectionShellPlaceholderProps) {
  return (
    <section className="rounded-xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-teal-200/70 bg-teal-50 text-teal-700">
          <Icon className="size-5" strokeWidth={1.9} />
        </div>
        <div className="space-y-1">
          <h2 className="text-base font-semibold tracking-tight text-slate-900">
            {title}
          </h2>
          <p className="text-sm text-slate-600">{description}</p>
        </div>
      </div>
    </section>
  );
}
