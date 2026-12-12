import { ExternalLink, Globe, Send } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";
import type { TeamMember } from "@/types/models";
import { getMemberLinks, type MemberLinkKind } from "./social-links";

const ICON_LINK_CLASS =
  "inline-flex size-11 items-center justify-center rounded-md text-pub-muted outline-none transition-colors hover:bg-pub-alt hover:text-pub-fg focus-visible:ring-2 focus-visible:ring-pub-accent focus-visible:ring-offset-2";

const BUTTON_CLASS =
  "inline-flex h-10 items-center gap-2 rounded-full border border-pub-line-strong bg-pub-card px-4 text-sm font-medium text-pub-fg outline-none transition-colors hover:bg-pub-alt focus-visible:ring-2 focus-visible:ring-pub-accent focus-visible:ring-offset-2";

function GithubMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.34.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.4-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

function LinkedinMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
    </svg>
  );
}

function iconFor(kind: MemberLinkKind, className: string): ReactNode {
  switch (kind) {
    case "github":
      return <GithubMark className={className} />;
    case "linkedin":
      return <LinkedinMark className={className} />;
    case "telegram":
      return <Send className={className} aria-hidden="true" />;
    case "portfolio":
      return <Globe className={className} aria-hidden="true" />;
    default:
      return <ExternalLink className={className} aria-hidden="true" />;
  }
}

export function MemberSocialLinks({
  member,
  variant = "icons",
  className,
}: {
  member: Pick<
    TeamMember,
    | "full_name"
    | "github_url"
    | "linkedin_url"
    | "portfolio_url"
    | "telegram_url"
    | "social_links"
  >;
  variant?: "icons" | "buttons";
  className?: string;
}) {
  const links = getMemberLinks(member);
  if (links.length === 0) return null;

  const iconCls = variant === "icons" ? "size-5" : "size-4 shrink-0";

  return (
    <div
      className={cn(
        "flex flex-wrap items-center",
        variant === "buttons" ? "gap-2" : "gap-1",
        className,
      )}
    >
      {links.map((link) => (
        <a
          key={link.key}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${member.full_name} on ${link.label}`}
          className={variant === "buttons" ? BUTTON_CLASS : ICON_LINK_CLASS}
        >
          {iconFor(link.kind, iconCls)}
          {variant === "buttons" && <span>{link.label}</span>}
        </a>
      ))}
    </div>
  );
}
