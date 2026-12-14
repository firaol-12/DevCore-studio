"use client";

import { motion } from "framer-motion";
import { SidebarContent } from "./SidebarContent";
import type { AdminShellUser } from "./types";

interface AdminSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  user?: AdminShellUser | null;
  onLogout?: () => void;
}

export function AdminSidebar({
  collapsed,
  onToggleCollapse,
  user,
  onLogout,
}: AdminSidebarProps) {
  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 76 : 256 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 hidden h-screen shrink-0 overflow-hidden border-r border-adm-line bg-adm-chrome lg:flex lg:flex-col"
    >
      <SidebarContent
        collapsed={collapsed}
        onToggleCollapse={onToggleCollapse}
        user={user}
        onLogout={onLogout}
      />
    </motion.aside>
  );
}
