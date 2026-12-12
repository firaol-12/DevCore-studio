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
    <header className="sticky top-3 z-30 mx-4 mt-3 rounded-2xl border border-[#5F7F98]/35 bg-gradient-to-r from-[#08131F] via-[#16314A] to-[#2E4F6B] text-[#E8EFF3] shadow-md backdrop-blur-md sm:mx-6 lg:mx-8">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Left: Mobile drawer button + Breadcrumbs + Page Title */}
        <div className="flex min-w-0 items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="shrink-0 border-[#5F7F98]/50 bg-[#16314A]/60 text-[#E8EFF3] hover:bg-[#2E4F6B] hover:text-white lg:hidden"
          >
            <Menu className="size-4" />
          </Button>

          <div className="min-w-0">
            <nav
              aria-label="Breadcrumb"
              className="hidden items-center gap-1 text-xs font-medium text-[#A9BDC9] sm:flex"
            >
              {routeMeta.breadcrumbs.map((crumb, index) => {
                const isLast = index === routeMeta.breadcrumbs.length - 1;
                return (
                  <Fragment key={`${crumb.label}-${index}`}>
                    {index > 0 && (
                      <ChevronRight className="size-3.5 shrink-0 text-[#5F7F98]" />
                    )}
                    {crumb.href && !isLast ? (
                      <Link
                        href={crumb.href}
                        className="transition-colors hover:text-[#E8EFF3]"
                      >
                        {crumb.label}
                      </Link>
                    ) : (
                      <span
                        className={
                          isLast ? "truncate text-[#E8EFF3]" : "truncate"
                        }
                      >
                        {crumb.label}
                      </span>
                    )}
                  </Fragment>
                );
              })}
            </nav>

            <h1 className="truncate text-base font-semibold tracking-tight text-[#E8EFF3] sm:text-lg">
              {routeMeta.title}
            </h1>
          </div>
        </div>

        {/* Right: User Profile Menu */}
        <div className="flex shrink-0 items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  className="h-10 gap-2.5 rounded-lg border border-transparent px-2 text-[#E8EFF3] hover:border-[#5F7F98]/40 hover:bg-[#2E4F6B]/50 hover:text-white"
                />
              }
            >
              <Avatar size="default">
                {user?.avatarUrl ? (
                  <AvatarImage src={user.avatarUrl} alt={displayName} />
                ) : null}
                <AvatarFallback className="bg-[#E8EFF3] text-xs font-semibold text-[#16314A]">
                  {initials}
                </AvatarFallback>
              </Avatar>

              <div className="hidden text-left sm:block">
                <p className="max-w-[140px] truncate text-sm leading-tight font-medium text-[#E8EFF3]">
                  {displayName}
                </p>
                <p className="max-w-[140px] truncate text-[11px] leading-tight text-[#A9BDC9]">
                  {displaySubtitle}
                </p>
              </div>

              <ChevronDown className="hidden size-4 text-[#A9BDC9] sm:block" />
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" sideOffset={8} className="w-56">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="px-2 py-1.5">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {displayName}
                  </p>
                  <p className="truncate text-xs font-normal text-slate-500">
                    {displaySubtitle}
                  </p>
                </DropdownMenuLabel>
              </DropdownMenuGroup>

              <DropdownMenuSeparator />

              <DropdownMenuGroup>
                <DropdownMenuItem render={<Link href="/admin/profile" />}>
                  <UserCircle className="size-4 text-slate-500" />
                  <span>My Profile</span>
                </DropdownMenuItem>
                <DropdownMenuItem render={<Link href="/admin/settings" />}>
                  <Settings className="size-4 text-slate-500" />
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
