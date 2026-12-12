import { Compass, Target, type LucideIcon } from "lucide-react";

import { ABOUT_CONTENT } from "@/config/site";

const ITEMS: readonly {
  id: string;
  title: string;
  body: string;
  Icon: LucideIcon;
}[] = [
  {
    id: "mission",
    title: "Our Mission",
    body: ABOUT_CONTENT.mission,
    Icon: Target,
  },
  {
    id: "vision",
    title: "Our Vision",
    body: ABOUT_CONTENT.vision,
    Icon: Compass,
  },
];

export function MissionVisionSection() {
  return (
    <section className="container-page pb-12 pt-0" aria-label="Mission and vision">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {ITEMS.map(({ id, title, body, Icon }) => (
          <article
            key={id}
            className="rounded-xl border border-ah-frost/50 bg-white p-8"
          >
            <div className="flex size-11 items-center justify-center rounded-lg bg-ah-ice text-ah-midnight">
              <Icon className="size-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-xl font-bold text-ah-midnight">{title}</h2>
            <p className="mt-3 leading-relaxed text-ah-marine">{body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
