import Link from "next/link";
import { Blocks, Code, Layers, ShieldCheck, Sparkles } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { HERO_CONTENT } from "@/config/site";
import { Button } from "@/components/ui/button";
import { StaggerGroup, StaggerItem } from "./motion";

const PILLAR_ICONS: readonly LucideIcon[] = [
  Blocks,
  Layers,
  Sparkles,
  ShieldCheck,
];

export function CapabilitiesStrip() {
  return (
    <section
      aria-labelledby="capabilities-heading"
      className="border-y border-ah-frost/50 bg-ah-ice py-20 lg:py-24"
    >
      <div className="container-page">
        <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-ah-muted-text">
              Engineering from day one
            </p>
            <h2
              id="capabilities-heading"
              className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl"
            >
              <span className="block text-ah-midnight">Why teams trust</span>
              <span className="block text-cobalt">our craft.</span>
            </h2>
            <Button
              asChild
              variant="outline"
              className="mt-6 h-11 rounded-full border border-ah-frost/70 bg-white px-6 font-semibold text-ah-midnight transition-colors hover:bg-ah-ice focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2"
            >
              <Link href="/about">About Us</Link>
            </Button>
          </div>
          <div className="lg:col-span-6">
            <p className="text-lg text-ah-marine">
              We plan before we build, keep our code readable and tested, and
              stay in close contact with clients through each milestone.
            </p>
          </div>
        </div>

        <StaggerGroup
          as="ul"
          stagger={0.08}
          amount={0.2}
          className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
        >
          {HERO_CONTENT.pillars.map(({ title, description }, index) => {
            const Icon = PILLAR_ICONS[index] ?? Code;
            return (
              <StaggerItem as="li" key={title} className="flex">
                <div className="group w-full rounded-2xl border border-ah-frost/50 bg-white p-6 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-ah-muted/60 hover:shadow-sm motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                  <span className="grid size-11 place-items-center rounded-xl bg-ah-ice text-ah-midnight">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 font-semibold text-ah-midnight">{title}</h3>
                  <p className="mt-2 text-sm text-ah-marine">{description}</p>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerGroup>
      </div>
    </section>
  );
}
