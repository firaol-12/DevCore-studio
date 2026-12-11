import { Globe } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { TeamMember } from "@/types/models";

const ICON_LINK_CLASS =
  "inline-flex size-11 items-center justify-center rounded-md text-slate-600 outline-none transition-colors hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2";

const BUTTON_CLASS =
  "min-h-11 border-slate-300 text-slate-900 focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2";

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

export function MemberSocialLinks({
  member,
  variant = "icons",
  className,
}: {
  member: Pick<
    TeamMember,
    "full_name" | "github_url" | "linkedin_url" | "portfolio_url"
  >;
  variant?: "icons" | "buttons";
  className?: string;
}) {
  const links: { key: string; label: string; href: string; icon: ReactNode }[] =
    [];
  const iconCls = variant === "icons" ? "size-5" : "size-4";

  if (member.github_url) {
    links.push({
      key: "github",
      label: "GitHub",
      href: member.github_url,
      icon: <GithubMark className={iconCls} />,
    });
  }
  if (member.linkedin_url) {
    links.push({
      key: "linkedin",
      label: "LinkedIn",
      href: member.linkedin_url,
      icon: <LinkedinMark className={iconCls} />,
    });
  }
  if (member.portfolio_url) {
    links.push({
      key: "portfolio",
      label: "Portfolio",
      href: member.portfolio_url,
      icon: <Globe className={iconCls} aria-hidden="true" />,
    });
  }

  if (links.length === 0) return null;

  return (
    <div className={cn("flex flex-wrap items-center gap-1", variant === "buttons" && "gap-2", className)}>
      {links.map((link) => {
        const ariaLabel = `${member.full_name} on ${link.label}`;
        if (variant === "buttons") {
          return (
            <Button
              key={link.key}
              asChild
              variant="outline"
              className={BUTTON_CLASS}
            >
              <a
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={ariaLabel}
              >
                {link.icon}
                {link.label}
              </a>
            </Button>
          );
        }
        return (
          <a
            key={link.key}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={ariaLabel}
            className={ICON_LINK_CLASS}
          >
            {link.icon}
          </a>
        );
      })}
    </div>
  );
}
