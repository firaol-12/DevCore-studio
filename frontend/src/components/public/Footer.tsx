import Link from "next/link";
import { Lock } from "lucide-react";

import {
  PUBLIC_NAV_ITEMS,
  SERVICES_LIST,
  SITE_INFO,
} from "@/config/site";

const linkClass =
  "text-slate-300 transition-colors hover:text-white focus-visible:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 rounded-sm";

const headingClass = "text-sm font-semibold text-white";

const iconLinkClass =
  "inline-flex size-11 items-center justify-center rounded-full text-slate-700 transition-colors hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]";

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.69 1.25 3.35.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
    </svg>
  );
}

async function CurrentYear() {
  "use cache";
  return new Date().getFullYear();
}

export default function Footer() {
  const { name, tagline, contactEmail, location, social } = SITE_INFO;
  const companyLinks = PUBLIC_NAV_ITEMS.filter((i) => i.href !== "/services");

  return (
    <footer>
      <div className="bg-[#0B1120] text-slate-300">
        <div className="container-page pt-16">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
              <rect width="32" height="32" rx="7" fill="#1D4ED8" />
              <path
                d="M10 9h6a7 7 0 0 1 0 14h-6V9Zm4 4v6h2a3 3 0 0 0 0-6h-2Z"
                fill="#fff"
                fillRule="evenodd"
              />
            </svg>
            <span className="text-lg font-semibold text-white">{name}</span>
          </Link>
          <p className="mt-3 text-sm text-slate-300">{tagline}</p>

          <div className="mt-10 grid grid-cols-2 gap-10 lg:grid-cols-4">
            <nav aria-label="Company">
              <h2 className={headingClass}>Company</h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                {companyLinks.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className={linkClass}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label="Services">
              <h2 className={headingClass}>Services</h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                {SERVICES_LIST.map((service) => (
                  <li key={service.slug}>
                    <Link
                      href={`/services?service=${service.slug}`}
                      className={linkClass}
                    >
                      {service.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label="Connect">
              <h2 className={headingClass}>Connect</h2>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <a
                    href={`mailto:${contactEmail}`}
                    className={`${linkClass} break-all`}
                  >
                    {contactEmail}
                  </a>
                </li>
                <li className="text-slate-400">{location}</li>
                <li>
                  <a
                    href={social.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    GitHub
                  </a>
                </li>
                <li>
                  <a
                    href={social.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    LinkedIn
                  </a>
                </li>
              </ul>
            </nav>

            <nav aria-label="Team Portal">
              <h2 className={headingClass}>Team Portal</h2>
              <p className="mt-4 text-sm text-slate-400">
                For {name} team members.
              </p>
              <Link
                href="/login"
                className={`${linkClass} mt-3 inline-flex items-center gap-1.5 text-sm`}
              >
                <Lock className="size-3.5" aria-hidden="true" />
                Admin / Team Portal
              </Link>
            </nav>
          </div>

          <div aria-hidden="true" className="mt-14 select-none overflow-hidden">
            <p className="translate-y-[18%] whitespace-nowrap text-5xl font-extrabold leading-none tracking-tighter text-white/10 sm:text-7xl lg:text-[7rem]">
              {name.toUpperCase()}
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200 bg-white py-4 text-slate-600">
        <div className="container-page flex flex-col items-center justify-between gap-4 pb-16 text-xs sm:flex-row sm:pb-4 sm:pr-28">
          <p>
            © <CurrentYear /> {name}. All rights reserved.
          </p>
          <div className="flex items-center gap-2">
            <a
              href={social.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${name} on GitHub`}
              className={iconLinkClass}
            >
              <GitHubIcon />
            </a>
            <a
              href={social.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${name} on LinkedIn`}
              className={iconLinkClass}
            >
              <LinkedInIcon />
            </a>
          </div>
          <p>Built with Next.js &amp; Django DRF</p>
        </div>
      </div>
    </footer>
  );
}
