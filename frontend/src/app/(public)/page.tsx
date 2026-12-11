import type { Metadata } from "next";
import { Suspense } from "react";

import { CapabilitiesStrip } from "@/components/public/home/CapabilitiesStrip";
import { HeroSection } from "@/components/public/home/HeroSection";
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
      <HeroSection />
      <CapabilitiesStrip />
      <ServicesPreview />
      <Suspense fallback={<HomeDataSectionsSkeleton />}>
        <HomeDataSections />
      </Suspense>
    </>
  );
}
