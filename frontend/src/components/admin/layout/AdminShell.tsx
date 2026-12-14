"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useTheme } from "@/components/providers/ThemeProvider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAdminSession } from "@/hooks/useAdminSession";
import { AdminHeader } from "./AdminHeader";
import { AdminIntroSplash } from "./AdminIntroSplash";
import { AdminMobileDrawer } from "./AdminMobileDrawer";
import { AdminSidebar } from "./AdminSidebar";
import type { AdminShellUser } from "./types";

interface AdminShellProps {
  children: React.ReactNode;
  user?: AdminShellUser | null;
  onLogout?: () => void;
}

export function AdminShell({
  children,
  user: propUser,
  onLogout: propOnLogout,
}: AdminShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const pathname = usePathname();
  const { resolved } = useTheme();

  const { user: sessionUser, isLoggingOut, logout } = useAdminSession();
  const activeUser = propUser !== undefined ? propUser : sessionUser;

  const requestLogout = () => {
    setMobileMenuOpen(false);
    if (propOnLogout) {
      propOnLogout();
      return;
    }
    setLogoutConfirmOpen(true);
  };

  const confirmLogout = async () => {
    await logout();
    setLogoutConfirmOpen(false);
  };

  return (
    <TooltipProvider delay={150}>
      <AdminIntroSplash />
      <div
        data-admin-root=""
        className="flex min-h-screen w-full bg-adm-page text-adm-fg"
      >
        {/* Desktop Persistent Collapsible Sidebar */}
        <AdminSidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
          user={activeUser}
          onLogout={requestLogout}
        />

        {/* Mobile & Tablet Collapsible Drawer */}
        <AdminMobileDrawer
          open={mobileMenuOpen}
          onOpenChange={setMobileMenuOpen}
          user={activeUser}
          onLogout={requestLogout}
        />

        {/* Main Workspace Area */}
        <div className="flex min-w-0 flex-1 flex-col">
          <AdminHeader
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            user={activeUser}
            onLogout={requestLogout}
          />

          <main className="flex-1">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
            >
              {children}
            </motion.div>
          </main>
        </div>

        <AlertDialog
          open={logoutConfirmOpen}
          onOpenChange={(open) => {
            if (!isLoggingOut) setLogoutConfirmOpen(open);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Sign out of Admin Dashboard?</AlertDialogTitle>
              <AlertDialogDescription>
                Your active session will be closed and you will be redirected to
                the login page.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isLoggingOut}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={isLoggingOut}
                onClick={() => void confirmLogout()}
                className="gap-1.5"
              >
                {isLoggingOut && <Loader2 className="size-3.5 animate-spin" />}
                <span>Sign Out</span>
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <Toaster richColors position="top-right" theme={resolved} />
      </div>
    </TooltipProvider>
  );
}
