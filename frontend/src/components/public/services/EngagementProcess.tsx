import { DELIVERY_STAGES } from "@/config/site";

export function EngagementProcess() {
  return (
    <section
      className="border-y border-ah-frost/50 bg-ah-ice py-16 lg:py-20"
      aria-labelledby="engagement-process-heading"
    >
      <div className="container-page">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-ah-muted-text">
          How We Deliver
        </p>
        <h2
          id="engagement-process-heading"
          className="mt-2 text-3xl font-bold tracking-tight text-ah-midnight sm:text-4xl"
        >
          From Idea to Production
        </h2>
        <p className="mt-3 max-w-2xl text-ah-marine">
          Every engagement follows the same four stages, so you always know what
          is happening and what comes next.
        </p>

        <ol className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {DELIVERY_STAGES.map((stage, index) => (
            <li
              key={stage.title}
              className="rounded-xl border border-ah-frost/50 bg-white p-6"
            >
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm font-medium text-ah-muted-text">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="h-px flex-1 bg-ah-frost/60" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-ah-midnight">
                {stage.title}
              </h3>
              <p className="mt-2 text-sm text-ah-marine">{stage.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
