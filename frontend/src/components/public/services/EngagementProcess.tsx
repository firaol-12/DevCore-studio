interface ProcessStep {
  number: string;
  title: string;
  description: string;
}

const PROCESS_STEPS: readonly ProcessStep[] = [
  {
    number: "01",
    title: "Discovery & Scope",
    description:
      "We learn your goals, users, and constraints, then agree on what to build first.",
  },
  {
    number: "02",
    title: "Architecture & Specs",
    description:
      "We turn the scope into clear requirements, a system design, and a technical plan.",
  },
  {
    number: "03",
    title: "Iterative Build",
    description:
      "We build in small increments, share working software often, and adjust based on feedback.",
  },
  {
    number: "04",
    title: "Launch & Support",
    description:
      "We deploy to production, hand over documentation, and stay available for ongoing improvements.",
  },
];

export function EngagementProcess() {
  return (
    <section
      className="border-y border-slate-200 bg-slate-50 py-16 lg:py-20"
      aria-labelledby="engagement-process-heading"
    >
      <div className="container-page">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#1D4ED8]">
          How We Deliver
        </p>
        <h2
          id="engagement-process-heading"
          className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl"
        >
          From Idea to Production
        </h2>
        <p className="mt-3 max-w-2xl text-slate-600">
          Every engagement follows the same four stages, so you always know what
          is happening and what comes next.
        </p>

        <ol className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PROCESS_STEPS.map((step) => (
            <li
              key={step.number}
              className="rounded-xl border border-slate-200 bg-white p-6"
            >
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm font-medium text-[#1D4ED8]">
                  {step.number}
                </span>
                <span className="h-px flex-1 bg-slate-200" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">
                {step.title}
              </h3>
              <p className="mt-2 text-sm text-slate-600">{step.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
