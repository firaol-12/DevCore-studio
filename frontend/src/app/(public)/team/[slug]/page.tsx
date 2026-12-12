import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MemberAchievements } from "@/components/public/team/MemberAchievements";
import { MemberProfileHeader } from "@/components/public/team/MemberProfileHeader";
import { MemberProjects } from "@/components/public/team/MemberProjects";
import { MemberResponsibilities } from "@/components/public/team/MemberResponsibilities";
import { MemberSidebar } from "@/components/public/team/MemberSidebar";
import { SITE_INFO } from "@/config/site";
import { getPublicTeam, getPublicTeamMemberBySlug } from "@/lib/api-client";

import { loadMemberProfile } from "./data";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  try {
    const members = await getPublicTeam();
    const params = members.filter((m) => m.is_active === true).map((m) => ({ slug: m.slug }));
    return params.length > 0 ? params : [{ slug: "__placeholder__" }];
  } catch {
    return [{ slug: "__placeholder__" }];
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  if (slug === "__placeholder__") {
    return {
      title: `Team Member Not Found | ${SITE_INFO.name}`,
      robots: { index: false },
    };
  }
  const member = await getPublicTeamMemberBySlug(slug);
  if (!member || member.is_active !== true) {
    return {
      title: `Team Member Not Found | ${SITE_INFO.name}`,
      robots: { index: false },
    };
  }
  return {
    title: `${member.full_name} | ${SITE_INFO.name}`,
    description: member.short_bio,
  };
}

export default async function TeamMemberPage({ params }: PageProps) {
  // Resolved before any streaming starts so unknown slugs get a real 404 status.
  const { slug } = await params;
  if (slug === "__placeholder__") notFound();
  const profile = await loadMemberProfile(slug);
  if (!profile) notFound();
  const { member, projects } = profile;

  return (
    <>
      <MemberProfileHeader member={member} />
      <div className="container-page py-10 lg:py-14">
        <div className="mt-0 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-8">
            <MemberResponsibilities member={member} />
            <MemberProjects projects={projects} />
            <MemberAchievements member={member} />
          </div>
          <div className="self-start lg:sticky lg:top-24 lg:col-span-4">
            <MemberSidebar member={member} />
          </div>
        </div>
      </div>
    </>
  );
}
