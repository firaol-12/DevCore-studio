"use client";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { SidebarContent } from "./SidebarContent";
import type { AdminShellUser } from "./types";

interface AdminMobileDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user?: AdminShellUser | null;
  onLogout?: () => void;
}

export function AdminMobileDrawer({
  open,
  onOpenChange,
  user,
  onLogout,
}: AdminMobileDrawerProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        showCloseButton={true}
        className="w-72 border-r border-adm-line bg-adm-chrome p-0 text-adm-fg sm:max-w-72"
      >
        <SheetTitle className="sr-only text-adm-fg">Admin Navigation</SheetTitle>
        <SheetDescription className="sr-only text-adm-muted">
          Navigate between admin dashboard sections
        </SheetDescription>
        <SidebarContent
          collapsed={false}
          onNavigate={() => onOpenChange(false)}
          user={user}
          onLogout={onLogout}
        />
      </SheetContent>
    </Sheet>
  );
}
