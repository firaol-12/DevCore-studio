"use client";

import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  Settings,
  UserCircle,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "@/components/public/ThemeToggle";
import { getAdminRouteMeta } from "./nav-config";
import type { AdminShellUser } from "./types";

interface AdminHeaderProps {
  onOpenMobileMenu: () => void;
  user?: AdminShellUser | null;
  onLogout?: () => void;
}

function getInitials(name?: string): string {
  if (!name) return "AD";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AdminHeader({
  onOpenMobileMenu,
  user,
  onLogout,
}: AdminHeaderProps) {
  const pathname = usePathname();
  const routeMeta = getAdminRouteMeta(pathname);
  const displayName = user?.fullName || "Admin Session";
  const displaySubtitle = user?.email || user?.role || "Auth pending";
  const initials = getInitials(user?.fullName);

  return (
    <header className="sticky top-0 z-30 w-full border-b border-adm-line bg-adm-header backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Mobile drawer button + Breadcrumbs + Page Title */}
        <div className="flex min-w-0 items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="shrink-0 text-adm-fg-2 hover:bg-adm-fill hover:text-adm-fg lg:hidden"
          >
            <Menu className="size-4" />
          </Button>

          <div className="min-w-0">
            <nav
              aria-label="Breadcrumb"
              className="hidden items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-adm-muted sm:flex"
            >
              {routeMeta.breadcrumbs.map((crumb, index) => {
                const isLast = index === routeMeta.breadcrumbs.length - 1;
                return (
                  <Fragment key={`${crumb.label}-${index}`}>
                    {index > 0 && (
                      <ChevronRight className="size-3.5 shrink-0 text-adm-icon" />
                    )}
                    {crumb.href && !isLast ? (
                      <Link
                        href={crumb.href}
                        className="transition-colors hover:text-adm-fg"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span
                        className={
                          isLast ? "truncate text-adm-fg" : "truncate"
                        }
                      >
                        {crumb.label}
                      </span>
                    )}
                  </Fragment>
                );
              })}
            </nav>

            <h1 className="truncate text-base font-semibold tracking-tight text-adm-fg sm:text-lg">
              {routeMeta.title}
            </h1>
          </div>
        </div>

        {/* Right: User Profile Menu */}
        <div className="flex shrink-0 items-center gap-2">
          <div data-public-root className="contents">
            <ThemeToggle tone="light" />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  className="h-10 gap-2.5 rounded-full border border-adm-line bg-adm-card pl-1 pr-3 text-adm-fg hover:bg-adm-fill"
                />
              }
            >
              <Avatar size="default">
                {user?.avatarUrl ? (
                  <AvatarImage src={user.avatarUrl} alt={displayName} />
                ) : null}
                <AvatarFallback className="bg-cobalt text-xs font-semibold text-white">
                  {initials}
                </AvatarFallback>
              </Avatar>

              <div className="hidden text-left sm:block">
                <p className="max-w-[140px] truncate text-sm leading-tight font-medium text-adm-fg">
                  {displayName}
                </p>
                <p className="max-w-[140px] truncate text-[11px] leading-tight text-adm-muted">
                  {displaySubtitle}
                </p>
              </div>

              <ChevronDown className="hidden size-4 text-adm-icon sm:block" />
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" sideOffset={8} className="w-56">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="px-2 py-1.5">
                  <p className="truncate text-sm font-medium text-adm-fg">
                    {displayName}
                  </p>
                  <p className="truncate text-xs font-normal text-adm-muted">
                    {displaySubtitle}
                  </p>
                </DropdownMenuLabel>
              </DropdownMenuGroup>

              <DropdownMenuSeparator />

              <DropdownMenuGroup>
                <DropdownMenuItem render={<Link href="/admin/profile" />}>
                  <UserCircle className="size-4 text-adm-icon" />
                  <span>My Profile</span>
                </DropdownMenuItem>
                <DropdownMenuItem render={<Link href="/admin/settings" />}>
                  <Settings className="size-4 text-adm-icon" />
                  <span>Settings</span>
                </DropdownMenuItem>
              </DropdownMenuGroup>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                variant="destructive"
                disabled={!onLogout}
                onClick={onLogout}
              >
                <LogOut className="size-4" />
                <span>Logout</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
