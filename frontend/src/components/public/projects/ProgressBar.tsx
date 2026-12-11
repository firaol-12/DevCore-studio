import { cn } from "@/lib/utils";

export function ProgressBar({
  value,
  label = true,
  className,
}: {
  value: number;
  label?: boolean;
  className?: string;
}) {
  const pct = Number.isFinite(value)
    ? Math.min(100, Math.max(0, Math.round(value)))
    : 0;
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Project progress: ${pct}%`}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200"
      >
        <div
          className="h-full rounded-full bg-[#1D4ED8]"
          style={{ width: `${pct}%` }}
        />
      </div>
      {label && (
        <span
          aria-hidden="true"
          className="text-xs font-medium tabular-nums text-slate-600"
        >
          {pct}%
        </span>
      )}
    </div>
  );
}
