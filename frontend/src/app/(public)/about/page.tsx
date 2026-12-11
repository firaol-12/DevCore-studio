import type { Metadata } from "next";

import { AboutCtaBand } from "@/components/public/about/AboutCtaBand";
import { AboutHeader } from "@/components/public/about/AboutHeader";
import { CapabilitiesMatrix } from "@/components/public/about/CapabilitiesMatrix";
import { GuidingPrincipleBanner } from "@/components/public/about/GuidingPrincipleBanner";
import { MissionVisionSection } from "@/components/public/about/MissionVisionSection";
import { ValuesSection } from "@/components/public/about/ValuesSection";
import { SITE_INFO } from "@/config/site";

export const metadata: Metadata = {
  title: `About Us | ${SITE_INFO.name}`,
  description: SITE_INFO.description,
};

export default function AboutPage() {
  return (
    <>
      <AboutHeader />
      <GuidingPrincipleBanner />
      <MissionVisionSection />
      <ValuesSection />
      <CapabilitiesMatrix />
      <AboutCtaBand />
    </>
  );
}
