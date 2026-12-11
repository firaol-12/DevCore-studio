import { ABOUT_CONTENT } from "@/config/site";

export function ValuesSection() {
  return (
    <section
      className="border-y border-slate-200 bg-slate-50 py-16 lg:py-20"
      aria-labelledby="values-heading"
    >
      <div className="container-page">
        <h2
          id="values-heading"
          className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl"
        >
          How We Work &amp; What We Value
        </h2>
        <p className="mt-3 max-w-2xl text-slate-600">
          These principles shape how we plan, build, and collaborate on every
          project.
        </p>

        <ol className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {ABOUT_CONTENT.values.map((value, index) => (
            <li
              key={value.title}
              className="rounded-xl border border-slate-200 bg-white p-6"
            >
              <span className="inline-block rounded-md border border-[#1D4ED8]/20 bg-[#EFF6FF] px-2 py-0.5 font-mono text-xs font-medium text-[#1D4ED8]">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-4 text-lg font-bold text-slate-900">
                {value.title}
              </h3>
              <p className="mt-2 text-sm text-slate-600">{value.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
