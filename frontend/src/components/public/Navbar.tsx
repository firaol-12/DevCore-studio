"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Lock, Menu } from "lucide-react";
import {
  LayoutGroup,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";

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

type HeroState = "solid-dark" | "glass-dark" | "light";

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
  const [hero, setHero] = useState<{ path: string; value: HeroState }>({
    path: "/",
    value: "solid-dark",
  });
  const headerRef = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (pathname !== "/") return;
    let raf = 0;
    let heroEl: Element | null = null;

    const compute = (): boolean => {
      heroEl ??= document.querySelector("[data-dark-hero]");
      if (!heroEl) return false;
      const navH = headerRef.current?.offsetHeight || 64;
      const rect = heroEl.getBoundingClientRect();
      let value: HeroState;
      if (rect.top >= navH) value = "solid-dark";
      else if (rect.bottom > navH) value = "glass-dark";
      else value = "light";
      setHero((prev) =>
        prev.path === pathname && prev.value === value
          ? prev
          : { path: pathname, value },
      );
      return true;
    };

    const schedule = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        compute();
      });
    };

    raf = requestAnimationFrame(() => {
      raf = 0;
      if (!compute()) {
        raf = requestAnimationFrame(() => {
          raf = 0;
          compute();
        });
      }
    });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [pathname]);

  const appearance: HeroState =
    pathname === "/"
      ? hero.path === pathname
        ? hero.value
        : "solid-dark"
      : "light";
  const dark = appearance !== "light";

  const closeMenu = () => setOpen(false);

  return (
    <header
      ref={headerRef}
      className={cn(
        "sticky top-0 z-40 w-full border-b transition-[background-color,border-color,box-shadow] duration-300",
        appearance === "solid-dark" && "border-white/10 bg-[#000000]",
        appearance === "glass-dark" &&
          "border-white/10 bg-black/60 backdrop-blur-md",
        appearance === "light" &&
          "border-slate-200 bg-white/90 backdrop-blur-md",
        appearance === "light" && scrolled && "shadow-sm",
      )}
    >
      <div className="container-page flex h-16 items-center justify-between">
        <Link
          href="/"
          className={cn(
            "flex items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
            dark
              ? "focus-visible:ring-white/80 focus-visible:ring-offset-black"
              : "focus-visible:ring-[#1D4ED8]",
          )}
        >
          <BrandMark />
          <span
            className={cn(
              "text-base font-semibold tracking-tight",
              dark ? "text-white" : "text-slate-900",
            )}
          >
            {SITE_INFO.name}
          </span>
        </Link>

        <LayoutGroup id="navbar">
          <nav
            aria-label="Primary"
            className="hidden h-full lg:flex lg:items-stretch lg:gap-1"
          >
            {PUBLIC_NAV_ITEMS.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex h-full items-center px-3 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-offset-2",
                    dark
                      ? "focus-visible:ring-white/80 focus-visible:ring-offset-black"
                      : "focus-visible:ring-[#1D4ED8]",
                    active
                      ? dark
                        ? "font-semibold text-white"
                        : "font-semibold text-[#1D4ED8]"
                      : dark
                        ? "text-white/75 hover:text-white"
                        : "text-slate-600 hover:text-slate-900",
                  )}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="navbar-active-indicator"
                      aria-hidden="true"
                      className={cn(
                        "absolute inset-x-0 -bottom-px h-0.5 rounded-full",
                        dark ? "bg-[#3B82F6]" : "bg-[#1D4ED8]",
                      )}
                      transition={
                        reduced
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 380, damping: 32 }
                      }
                    />
                  )}
                </Link>
              );
            })}
          </nav>
        </LayoutGroup>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href="/login"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-offset-2",
              dark
                ? "text-white/75 hover:text-white focus-visible:ring-white/80 focus-visible:ring-offset-black"
                : "text-slate-500 hover:text-slate-900 focus-visible:ring-[#1D4ED8]",
            )}
          >
            <Lock className="size-3.5" aria-hidden="true" />
            Team Portal
          </Link>
          <Button
            asChild
            className="h-9 rounded-full bg-[#1D4ED8] px-5 font-semibold text-white hover:bg-[#1E40AF] focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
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
                className={cn(
                  "size-10",
                  dark
                    ? "text-white hover:bg-white/10 hover:text-white"
                    : "text-slate-700",
                )}
                aria-label="Open navigation menu"
              >
                <Menu className="size-5" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="w-[85%] max-w-sm border-slate-200 bg-white text-slate-900 backdrop-blur-none"
            >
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
                          ? "border-[#1D4ED8] bg-[#1D4ED8]/10 font-semibold text-[#1D4ED8]"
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
                  className="h-11 w-full rounded-full bg-[#1D4ED8] text-base font-semibold text-white hover:bg-[#1E40AF] focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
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
      <motion.div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-0 -bottom-px h-0.5 origin-left",
          dark ? "bg-[#3B82F6]" : "bg-[#1D4ED8]",
        )}
        style={{ scaleX: reduced ? scrollYProgress : scaleX }}
      />
    </header>
  );
}
