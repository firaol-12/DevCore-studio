"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock, Menu } from "lucide-react";

import { PUBLIC_NAV_ITEMS, SITE_INFO } from "@/config/site";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";

function isActivePath(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

function BrandMark() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="28" height="28" rx="6" fill="#1D4ED8" />
      <path d="M9 8h6a6 6 0 0 1 0 12H9V8Z" fill="#FFFFFF" />
      <rect x="12" y="11.5" width="3" height="5" fill="#1D4ED8" />
    </svg>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const closeMenu = () => setOpen(false);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full border-b border-slate-200 bg-white/90 backdrop-blur-md transition-all duration-200",
        scrolled && "shadow-sm",
      )}
    >
      <div className="container-page flex h-16 items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
        >
          <BrandMark />
          <span className="text-base font-semibold tracking-tight text-slate-900">
            {SITE_INFO.name}
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden lg:flex lg:items-center lg:gap-1">
          {PUBLIC_NAV_ITEMS.map((item) => {
            const active = isActivePath(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative rounded-md px-3 py-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2",
                  active
                    ? "font-semibold text-[#1D4ED8]"
                    : "text-slate-600 hover:text-slate-900",
                )}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3 -bottom-[13px] h-0.5 bg-[#1D4ED8]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-md text-sm text-slate-500 outline-none transition-colors hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
          >
            <Lock className="size-3.5" aria-hidden="true" />
            Team Portal
          </Link>
          <Button
            asChild
            className="h-9 bg-[#1D4ED8] px-4 text-white hover:bg-[#1E40AF]"
          >
            <Link href="/contact">Start a Project</Link>
          </Button>
        </div>

        <div className="lg:hidden">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-10 text-slate-700"
                aria-label="Open navigation menu"
              >
                <Menu className="size-5" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[85%] max-w-sm bg-white">
              <SheetHeader className="border-b border-slate-200 pr-14">
                <SheetTitle className="text-slate-900">
                  {SITE_INFO.name}
                </SheetTitle>
                <SheetDescription className="sr-only">
                  Site navigation links
                </SheetDescription>
              </SheetHeader>

              <nav
                aria-label="Mobile"
                className="flex flex-col gap-1 px-4"
              >
                {PUBLIC_NAV_ITEMS.map((item) => {
                  const active = isActivePath(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={closeMenu}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-[44px] items-center rounded-md border-l-2 px-3 text-base outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#1D4ED8]",
                        active
                          ? "border-[#1D4ED8] bg-slate-50 font-semibold text-[#1D4ED8]"
                          : "border-transparent text-slate-700 hover:bg-slate-50 hover:text-slate-900",
                      )}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>

              <div className="mt-auto flex flex-col gap-3 px-4 pb-6">
                <Separator className="bg-slate-200" />
                <Button
                  asChild
                  className="h-11 w-full bg-[#1D4ED8] text-base text-white hover:bg-[#1E40AF]"
                >
                  <Link href="/contact" onClick={closeMenu}>
                    Start a Project
                  </Link>
                </Button>
                <Link
                  href="/login"
                  onClick={closeMenu}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md text-sm text-slate-500 outline-none transition-colors hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                >
                  <Lock className="size-3.5" aria-hidden="true" />
                  Team Portal (Admin Login)
                </Link>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
