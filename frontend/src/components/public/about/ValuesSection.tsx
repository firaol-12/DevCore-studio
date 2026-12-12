import { ABOUT_CONTENT } from "@/config/site";

export function ValuesSection() {
  return (
    <section
      className="border-y border-ah-frost/50 bg-ah-ice py-16 lg:py-20"
      aria-labelledby="values-heading"
    >
      <div className="container-page">
        <h2
          id="values-heading"
          className="text-3xl font-bold tracking-tight text-ah-midnight sm:text-4xl"
        >
          How We Work &amp; What We Value
        </h2>
        <p className="mt-3 max-w-2xl text-ah-marine">
          {ABOUT_CONTENT.valuesIntro}
        </p>

        <ol className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {ABOUT_CONTENT.values.map((value, index) => (
            <li
              key={value.title}
              className="rounded-xl border border-ah-frost/50 bg-white p-6"
            >
              <span className="inline-block rounded-md border border-ah-frost/50 bg-ah-ice px-2 py-0.5 font-mono text-xs font-medium text-ah-marine">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-4 text-lg font-bold text-ah-midnight">
                {value.title}
              </h3>
              <p className="mt-2 text-sm text-ah-marine">{value.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
