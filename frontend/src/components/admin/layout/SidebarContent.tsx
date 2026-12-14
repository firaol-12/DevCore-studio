"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { AdminBrandMark } from "./AdminBrandMark";
import { ADMIN_NAV_ITEMS, isNavItemActive } from "./nav-config";
import type { AdminShellUser } from "./types";

interface SidebarContentProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
  user?: AdminShellUser | null;
  onLogout?: () => void;
}

export function SidebarContent({
  collapsed = false,
  onToggleCollapse,
  onNavigate,
  onLogout,
}: SidebarContentProps) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-adm-chrome text-adm-fg select-none">
      {/* Brand Header */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-adm-line px-4",
          collapsed ? "justify-center px-2" : "justify-between"
        )}
      >
        <Link
          href="/admin"
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-3 overflow-hidden rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-adm-accent/50",
            collapsed && "justify-center"
          )}
        >
          <AdminBrandMark size={36} className="shrink-0" />
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-adm-fg">
                DevCore Studio
              </p>
              <p className="truncate font-mono text-[11px] uppercase tracking-wider text-adm-muted">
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
            className="text-adm-icon hover:bg-adm-fill hover:text-adm-fg"
          >
            <PanelLeftClose className="size-4" />
          </Button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {onToggleCollapse && collapsed && (
        <div className="flex justify-center border-b border-adm-line py-2">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={onToggleCollapse}
                  aria-label="Expand sidebar"
                  className="text-adm-icon hover:bg-adm-fill hover:text-adm-fg"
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
          <p className="mb-2 px-2.5 font-mono text-[11px] tracking-wider text-adm-muted uppercase">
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
                "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-adm-accent/50",
                collapsed && "justify-center px-2",
                active
                  ? "bg-adm-active font-semibold text-adm-fg"
                  : "text-adm-fg-2 hover:bg-adm-fill hover:text-adm-fg"
              )}
            >
              {active && (
                <motion.span
                  layoutId="admin-sidebar-active-indicator"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className="absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-r-full bg-cobalt"
                />
              )}

              <Icon
                className={cn(
                  "size-[18px] shrink-0 transition-colors",
                  active ? "text-adm-accent" : "text-adm-icon"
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

      {/* Footer: public site link & logout */}
      <div className="mt-auto shrink-0 p-3">
        <Separator className="mb-3 bg-adm-line" />

        <div className="space-y-1">
          {collapsed ? (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Link
                    href="/"
                    aria-label="Public site"
                    className="flex h-9 items-center justify-center gap-2.5 rounded-lg px-3 text-sm text-adm-fg-2 outline-none hover:bg-adm-fill hover:text-adm-fg focus-visible:ring-2 focus-visible:ring-adm-accent/50"
                  />
                }
              >
                <ArrowLeft className="size-4 shrink-0" />
              </TooltipTrigger>
              <TooltipContent side="right">Public Site</TooltipContent>
            </Tooltip>
          ) : (
            <Link
              href="/"
              className="flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm text-adm-fg-2 outline-none hover:bg-adm-fill hover:text-adm-fg focus-visible:ring-2 focus-visible:ring-adm-accent/50"
            >
              <ArrowLeft className="size-4 shrink-0" />
              <span>Public Site</span>
            </Link>
          )}
        </div>

        <div className="mt-1">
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
                    className="w-full text-adm-fg-2 hover:bg-red-500/10 hover:text-red-600 disabled:opacity-50"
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
              className="w-full justify-start gap-2.5 px-3 text-adm-fg-2 hover:bg-red-500/10 hover:text-red-600 disabled:opacity-55"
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
