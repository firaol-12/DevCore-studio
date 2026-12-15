import type { LucideIcon } from "lucide-react";
import {
  Bot,
  Globe,
  LayoutDashboard,
  Settings,
  UserCircle,
  Users,
} from "lucide-react";

export interface AdminNavItem {
  id:
    | "overview"
    | "team"
    | "profile"
    | "landing-page"
    | "knowledge-base"
    | "settings";
  label: string;
  href: string;
  icon: LucideIcon;
  description: string;
}

export interface AdminBreadcrumb {
  label: string;
  href?: string;
}

export interface AdminRouteMeta {
  title: string;
  description: string;
  breadcrumbs: AdminBreadcrumb[];
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  {
    id: "overview",
    label: "Overview",
    href: "/admin",
    icon: LayoutDashboard,
    description: "Project statistics, recent progress, and team schedule",
  },
  {
    id: "team",
    label: "Team Members",
    href: "/admin/team",
    icon: Users,
    description: "Searchable directory of team roles and contributions",
  },
  {
    id: "profile",
    label: "My Profile",
    href: "/admin/profile",
    icon: UserCircle,
    description: "Personal details and private weekly journal",
  },
  {
    id: "landing-page",
    label: "Update Landing Page",
    href: "/admin/landing-page",
    icon: Globe,
    description: "Manage projects published to the public website",
  },
  {
    id: "knowledge-base",
    label: "Chatbot Documents",
    href: "/admin/knowledge-base",
    icon: Bot,
    description: "Upload, view, replace and delete the files the Ask AI chatbot answers from",
  },
  {
    id: "settings",
    label: "Settings",
    href: "/admin/settings",
    icon: Settings,
    description: "Account credentials, preferences, and session controls",
  },
];

export function isNavItemActive(pathname: string, href: string): boolean {
  if (href === "/admin") {
    return pathname === "/admin" || pathname === "/admin/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function getAdminRouteMeta(pathname: string): AdminRouteMeta {
  const matched = ADMIN_NAV_ITEMS.find((item) =>
    isNavItemActive(pathname, item.href)
  );

  if (!matched) {
    return {
      title: "Admin Dashboard",
      description: "DevCore Studio admin workspace",
      breadcrumbs: [{ label: "Admin", href: "/admin" }],
    };
  }

  if (matched.href === "/admin") {
    return {
      title: matched.label,
      description: matched.description,
      breadcrumbs: [
        { label: "Admin", href: "/admin" },
        { label: matched.label },
      ],
    };
  }

  return {
    title: matched.label,
    description: matched.description,
    breadcrumbs: [
      { label: "Admin", href: "/admin" },
      { label: matched.label },
    ],
  };
}
