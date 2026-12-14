import type { Metadata } from "next";
import { Suspense } from "react";

import { SingularityScrollHero } from "@/components/home/SingularityScrollHero";
import { CapabilitiesStrip } from "@/components/public/home/CapabilitiesStrip";
import { HeroEngineeringShowcase } from "@/components/public/home/HeroEngineeringShowcase";
import { HomeDataSections } from "@/components/public/home/HomeDataSections";
import { HomeDataSectionsSkeleton } from "@/components/public/home/HomeDataSectionsSkeleton";
import { ServicesPreview } from "@/components/public/home/ServicesPreview";
import { SITE_INFO } from "@/config/site";

export const metadata: Metadata = {
  title: `${SITE_INFO.name} — ${SITE_INFO.tagline}`,
  description: SITE_INFO.description,
};

export default function HomePage() {
  return (
    <>
      <SingularityScrollHero />
      <section
        aria-label="Engineering capabilities"
        className="bg-pub-page py-16 lg:py-20"
      >
        <div className="container-page">
          <div className="mx-auto max-w-5xl">
            <HeroEngineeringShowcase />
          </div>
        </div>
      </section>
      <CapabilitiesStrip />
      <ServicesPreview />
      <Suspense fallback={<HomeDataSectionsSkeleton />}>
        <HomeDataSections />
      </Suspense>
    </>
  );
}
