"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  Building2,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { ADMIN_NAV_ITEMS, isNavItemActive } from "./nav-config";
import type { AdminShellUser } from "./types";

interface SidebarContentProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
  user?: AdminShellUser | null;
  onLogout?: () => void;
}

function getInitials(name?: string): string {
  if (!name) return "AD";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function SidebarContent({
  collapsed = false,
  onToggleCollapse,
  onNavigate,
  user,
  onLogout,
}: SidebarContentProps) {
  const pathname = usePathname();
  const displayName = user?.fullName || "Admin Session";
  const displayRole = user?.role || "Auth pending";
  const initials = getInitials(user?.fullName);

  return (
    <div className="flex h-full flex-col bg-white text-slate-900 select-none">
      {/* Brand Header */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-slate-200/80 px-4",
          collapsed ? "justify-center px-2" : "justify-between"
        )}
      >
        <Link
          href="/admin"
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-3 overflow-hidden rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40",
            collapsed && "justify-center"
          )}
        >
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#16314A] text-[#E8EFF3] shadow-xs">
            <Building2 className="size-4.5" strokeWidth={2} />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-slate-900">
                Company Portal
              </p>
              <p className="truncate text-[11px] font-medium text-slate-500">
                Admin Workspace
              </p>
            </div>
          )}
        </Link>

        {onToggleCollapse && !collapsed && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            className="text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <PanelLeftClose className="size-4" />
          </Button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {onToggleCollapse && collapsed && (
        <div className="flex justify-center border-b border-slate-200/80 py-2">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={onToggleCollapse}
                  aria-label="Expand sidebar"
                  className="text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                />
              }
            >
              <PanelLeftOpen className="size-4" />
            </TooltipTrigger>
            <TooltipContent side="right">Expand sidebar</TooltipContent>
          </Tooltip>
        </div>
      )}

      {/* Navigation Links */}
      <nav
        aria-label="Admin navigation"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
      >
        {!collapsed && (
          <p className="mb-2 px-2.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Workspace
          </p>
        )}

        {ADMIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isNavItemActive(pathname, item.href);

          const linkElement = (
            <Link
              key={item.id}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#2E4F6B]/40",
                collapsed && "justify-center px-2",
                active
                  ? "bg-[#E8EFF3] text-[#08131F]"
                  : "text-[#5F7F98] hover:bg-[#E8EFF3]/60 hover:text-[#08131F]"
              )}
            >
              {active && (
                <motion.span
                  layoutId="admin-sidebar-active-indicator"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className="absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-r-full bg-[#16314A]"
                />
              )}

              <Icon
                className={cn(
                  "size-[18px] shrink-0 transition-colors",
                  active
                    ? "text-[#16314A]"
                    : "text-[#5F7F98] group-hover:text-[#16314A]"
                )}
                strokeWidth={active ? 2.1 : 1.85}
              />

              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );

          if (collapsed) {
            return (
              <Tooltip key={item.id}>
                <TooltipTrigger render={linkElement} />
                <TooltipContent side="right">{item.label}</TooltipContent>
              </Tooltip>
            );
          }

          return linkElement;
        })}
      </nav>

      {/* Bottom User Summary & Logout */}
      <div className="mt-auto shrink-0 p-3">
        <Separator className="mb-3 bg-slate-200/80" />

        <div
          className={cn(
            "flex items-center gap-3 rounded-lg border border-slate-200/80 bg-slate-50/80 p-2.5",
            collapsed && "justify-center border-transparent bg-transparent p-1"
          )}
        >
          <Avatar size="default" className="shrink-0">
            {user?.avatarUrl ? (
              <AvatarImage src={user.avatarUrl} alt={displayName} />
            ) : null}
            <AvatarFallback className="bg-teal-700/10 text-xs font-semibold text-teal-800">
              {initials}
            </AvatarFallback>
          </Avatar>

          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">
                {displayName}
              </p>
              <p className="truncate text-xs text-slate-500">{displayRole}</p>
            </div>
          )}
        </div>

        <div className="mt-2">
          {collapsed ? (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={onLogout}
                    disabled={!onLogout}
                    aria-label="Logout"
                    className="w-full text-slate-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                  />
                }
              >
                <LogOut className="size-4" />
              </TooltipTrigger>
              <TooltipContent side="right">
                {onLogout ? "Logout" : "Logout (available after auth setup)"}
              </TooltipContent>
            </Tooltip>
          ) : (
            <Button
              type="button"
              variant="ghost"
              onClick={onLogout}
              disabled={!onLogout}
              title={
                onLogout ? "Sign out" : "Logout will be connected in Auth phase"
              }
              className="w-full justify-start gap-2.5 px-3 text-slate-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-55"
            >
              <LogOut className="size-4 shrink-0" />
              <span>Logout</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
