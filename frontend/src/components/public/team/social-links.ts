import type { TeamMember } from "@/types/models";

export type MemberLinkKind =
  | "github"
  | "linkedin"
  | "telegram"
  | "portfolio"
  | "custom";

export interface MemberLink {
  key: string;
  label: string;
  href: string;
  kind: MemberLinkKind;
}

const MAX_LABEL = 32;

export function safeHttpUrl(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed === "") return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.href;
  } catch {
    return null;
  }
}

export function getMemberLinks(
  member: Pick<
    TeamMember,
    | "github_url"
    | "linkedin_url"
    | "portfolio_url"
    | "telegram_url"
    | "social_links"
  >,
): MemberLink[] {
  const links: MemberLink[] = [];
  const seen = new Set<string>();

  function add(key: string, label: string, kind: MemberLinkKind, raw: string | null | undefined) {
    const href = safeHttpUrl(raw);
    if (href === null || seen.has(href)) return;
    seen.add(href);
    links.push({ key, label, href, kind });
  }

  add("github", "GitHub", "github", member.github_url);
  add("linkedin", "LinkedIn", "linkedin", member.linkedin_url);
  add("telegram", "Telegram", "telegram", member.telegram_url);
  add("portfolio", "Portfolio", "portfolio", member.portfolio_url);

  (member.social_links ?? []).forEach((entry, i) => {
    const label = entry.label.trim().slice(0, MAX_LABEL).trim();
    if (label === "") return;
    add(`custom-${i}`, label, "custom", entry.url);
  });

  return links;
}
