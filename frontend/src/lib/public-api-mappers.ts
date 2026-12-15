/**
 * Converts the Django public API shapes (/api/public/...) into the models the
 * public pages use. The backend only returns visible rows (public projects,
 * public profiles of active members), so the visibility flags are always true.
 * Slugs double as ids so the existing id-based joins keep working.
 */
import { SERVICES_LIST } from "@/config/site";
import type { ContactPayload, Project, TeamMember } from "@/types/models";

export interface BackendProjectListItem {
  slug: string;
  title: string;
  type: "project" | "product";
  short_description: string;
  status: "in_progress" | "completed";
  is_featured: boolean;
  cover_image: string | null;
  technologies: string[];
}

export interface BackendContributor {
  slug: string;
  full_name: string;
  title: string;
  photo: string | null;
}

export interface BackendProjectDetail extends BackendProjectListItem {
  description: string;
  demo_url: string;
  repo_url: string;
  images: { image: string; order: number }[];
  contributors: BackendContributor[];
  created_at: string;
  updated_at: string;
}

export interface BackendMemberListItem {
  slug: string;
  full_name: string;
  title: string;
  photo: string | null;
}

export interface BackendMemberDetail extends BackendMemberListItem {
  bio: string;
  skills: string[];
  social_links: { platform: string; url: string }[];
  projects: BackendProjectListItem[];
}

export interface BackendContactPayload {
  name: string;
  email: string;
  subject: string;
  message: string;
}

const TYPE_LABELS: Record<BackendProjectListItem["type"], string> = {
  project: "Project",
  product: "Product",
};

const SOCIAL_LABELS: Record<string, string> = {
  twitter: "Twitter / X",
  other: "Website",
};

const SUBJECT_MAX = 150;

function nonEmpty(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

/** First sentence-sized summary of a longer bio for cards. */
function summary(text: string, max = 220): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf(" "));
  return `${cut.slice(0, end > 80 ? end : max).trim()}…`;
}

export function toProject(
  row: BackendProjectListItem,
  detail: BackendProjectDetail | null,
): Project {
  const completed = row.status === "completed";
  return {
    id: row.slug,
    slug: row.slug,
    title: row.title,
    thumbnail_url: row.cover_image,
    short_description: row.short_description,
    detailed_description: detail?.description || row.short_description,
    technologies: row.technologies,
    category: TYPE_LABELS[row.type] ?? "Project",
    status: completed ? "Completed" : "Ongoing",
    // The backend does not track progress or start/end dates.
    progress: completed ? 100 : null,
    start_date: null,
    completion_date: null,
    github_url: nonEmpty(detail?.repo_url),
    live_demo_url: nonEmpty(detail?.demo_url),
    is_published: true,
    is_featured: row.is_featured,
    team_members: detail?.contributors.map((c) => c.slug) ?? [],
  };
}

export function toTeamMember(
  row: BackendMemberListItem,
  detail: BackendMemberDetail | null,
): TeamMember {
  const links = detail?.social_links ?? [];
  const byPlatform = (platform: string) =>
    links.find((l) => l.platform === platform)?.url ?? null;
  return {
    id: row.slug,
    slug: row.slug,
    full_name: row.full_name,
    avatar_url: row.photo,
    role: row.title,
    short_bio: summary(detail?.bio ?? ""),
    responsibilities: [],
    skills: detail?.skills ?? [],
    tools: [],
    expertise: [],
    projects_worked_on: detail?.projects.map((p) => p.slug) ?? [],
    achievements: [],
    github_url: byPlatform("github"),
    linkedin_url: byPlatform("linkedin"),
    portfolio_url: byPlatform("portfolio"),
    social_links: links
      .filter((l) => l.platform in SOCIAL_LABELS)
      .map((l) => ({ label: SOCIAL_LABELS[l.platform], url: l.url })),
    is_active: true,
  };
}

/** The backend has no company or service fields, so both go in the subject line. */
export function toBackendContact(payload: ContactPayload): BackendContactPayload {
  const service = payload.service
    ? (SERVICES_LIST.find((s) => s.slug === payload.service)?.title ?? payload.service)
    : null;
  const parts = [
    service ? `Service: ${service}` : "General inquiry",
    payload.company ? `Company: ${payload.company}` : null,
  ].filter(Boolean);
  let subject = parts.join(" · ");
  if (subject.length > SUBJECT_MAX) subject = `${subject.slice(0, SUBJECT_MAX - 1)}…`;
  return {
    name: payload.name,
    email: payload.email,
    subject,
    message: payload.message,
  };
}
