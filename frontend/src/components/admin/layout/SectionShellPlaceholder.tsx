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
    <section className="rounded-2xl border border-adm-line bg-adm-card p-6 sm:p-8">
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-cobalt/30 bg-cobalt/10 text-adm-accent">
          <Icon className="size-5" strokeWidth={1.9} />
        </div>
        <div className="space-y-1">
          <h2 className="text-base font-semibold tracking-tight text-adm-fg">
            {title}
          </h2>
          <p className="text-sm text-adm-fg-2">{description}</p>
        </div>
      </div>
    </section>
  );
}
