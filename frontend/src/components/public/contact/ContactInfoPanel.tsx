import { Bot, Clock, Mail, MapPin, Send } from "lucide-react";
import type { ReactNode } from "react";

import { SITE_INFO } from "@/config/site";

import { CopyEmailButton } from "./CopyEmailButton";
import { OpenAskAiButton } from "./OpenAskAiButton";
import { safeHttpUrl } from "./safe-url";

const FOCUS_RING =
  "outline-none focus-visible:ring-2 focus-visible:ring-pub-accent focus-visible:ring-offset-2 focus-visible:ring-offset-pub-card";

const SOCIAL_PILL_CLASS = `inline-flex h-10 items-center gap-2 rounded-full border border-pub-line-strong bg-pub-card px-4 text-sm font-medium text-pub-fg transition-colors hover:bg-pub-alt ${FOCUS_RING}`;

interface SocialLink {
  label: string;
  href: string;
  icon: ReactNode;
}

function getSocialLinks(): SocialLink[] {
  const { github, linkedin, telegram } = SITE_INFO.social;
  const entries: { label: string; url: string | null; icon: ReactNode }[] = [
    { label: "GitHub", url: safeHttpUrl(github), icon: <GithubMark className="size-4" /> },
    { label: "LinkedIn", url: safeHttpUrl(linkedin), icon: <LinkedinMark className="size-4" /> },
    {
      label: "Telegram",
      url: safeHttpUrl(telegram),
      icon: <Send className="size-4" aria-hidden="true" />,
    },
  ];
  return entries.flatMap((e) =>
    e.url ? [{ label: e.label, href: e.url, icon: e.icon }] : [],
  );
}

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

function InfoRow({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-4">
      <div
        className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-pub-alt text-pub-fg"
        aria-hidden="true"
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <dt className="text-sm font-medium text-pub-muted">{label}</dt>
        <dd className="mt-1 text-pub-fg-2">{children}</dd>
      </div>
    </div>
  );
}

export function ContactInfoPanel() {
  const socialLinks = getSocialLinks();
  return (
    <div className="space-y-6">
      <section
        aria-labelledby="contact-details-heading"
        className="space-y-6 rounded-2xl border border-pub-line bg-pub-card p-6 sm:p-8"
      >
        <h2
          id="contact-details-heading"
          className="text-xl font-semibold text-pub-fg"
        >
          Contact Details
        </h2>

        <dl className="space-y-6">
          <InfoRow icon={<Mail className="size-5" />} label="Direct Email">
            <div className="flex items-center gap-2">
              <a
                href={`mailto:${SITE_INFO.contactEmail}`}
                className={`break-all rounded-sm font-semibold text-pub-fg hover:text-pub-accent ${FOCUS_RING}`}
              >
                {SITE_INFO.contactEmail}
              </a>
              <CopyEmailButton email={SITE_INFO.contactEmail} />
            </div>
          </InfoRow>

          <InfoRow
            icon={<MapPin className="size-5" />}
            label="Location & Timezone"
          >
            {SITE_INFO.location}
          </InfoRow>

          <InfoRow icon={<Clock className="size-5" />} label="Response Time">
            Typically responds within 1–2 business days
          </InfoRow>

          {socialLinks.length > 0 && (
            <InfoRow
              icon={<GithubMark className="size-5" />}
              label="Social & Engineering Links"
            >
              <div className="flex flex-wrap gap-2">
                {socialLinks.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${SITE_INFO.name} on ${link.label}`}
                    className={SOCIAL_PILL_CLASS}
                  >
                    {link.icon}
                    {link.label}
                  </a>
                ))}
              </div>
            </InfoRow>
          )}
        </dl>
      </section>

      <aside className="rounded-2xl border border-ah-frost/20 bg-pub-band p-6 text-white">
        <div className="flex items-start gap-4">
          <div
            className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-pub-band-elev text-ah-frost"
            aria-hidden="true"
          >
            <Bot className="size-5" />
          </div>
          <div>
            <h3 className="text-lg font-semibold">Have a quick question?</h3>
            <p className="mt-2 text-ah-frost">
              Get instant answers about our services, tech stack, and team
              before sending a full brief.
            </p>
            <div className="mt-4">
              <OpenAskAiButton />
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
