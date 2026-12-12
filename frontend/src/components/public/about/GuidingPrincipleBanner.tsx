import { ABOUT_CONTENT } from "@/config/site";

export function GuidingPrincipleBanner() {
  return (
    <section className="container-page py-12">
      <div className="rounded-2xl border border-ah-frost/20 bg-ah-midnight p-8 text-white sm:p-10 lg:p-12">
        <figure className="border-l-4 border-cobalt pl-6">
          <figcaption className="font-mono text-xs uppercase tracking-widest text-ah-frost">
            {ABOUT_CONTENT.principleLabel}
          </figcaption>
          <blockquote className="mt-4 text-xl font-semibold leading-snug text-white sm:text-2xl lg:text-3xl">
            <span aria-hidden="true">&ldquo;</span>
            {ABOUT_CONTENT.engineeringPrinciple}
            <span aria-hidden="true">&rdquo;</span>
          </blockquote>
        </figure>
      </div>
    </section>
  );
}
