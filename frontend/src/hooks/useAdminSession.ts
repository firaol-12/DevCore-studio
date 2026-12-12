"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import type { AdminShellUser } from "@/components/admin/layout/types";
import { getRefreshToken, normalizeApiError } from "@/lib/admin-api-client";
import { getAuthMe, logoutAuth } from "@/lib/api/auth";

export function useAdminSession() {
  const router = useRouter();
  const [user, setUser] = useState<AdminShellUser | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      if (!getRefreshToken()) {
        if (!active) return;
        setUser(null);
        setIsCheckingSession(false);
        return;
      }
      try {
        const me = await getAuthMe();
        if (!active) return;
        setUser({
          fullName: me.full_name || me.email,
          email: me.email,
          role: me.role || "member",
        });
      } catch (error) {
        if (!active) return;
        const info = normalizeApiError(error);
        // If live backend explicitly returns 401/403, redirect to login
        if (info.status === 401 || info.status === 403) {
          router.replace("/login?reason=session_expired");
          return;
        }
        setUser(null);
      } finally {
        if (active) setIsCheckingSession(false);
      }
    }

    void checkSession();
    return () => {
      active = false;
    };
  }, [router]);

  const logout = useCallback(async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    try {
      await logoutAuth();
      setUser(null);
      toast.success("Signed out successfully");
      router.push("/login");
    } catch (error) {
      const info = normalizeApiError(error);
      if (info.isNetworkOrMissingRoute) {
        setUser(null);
        toast.info("Backend logout endpoint unavailable", {
          description:
            "Cleared local session state and navigated to the login page.",
        });
        router.push("/login");
      } else {
        toast.error("Logout failed", { description: info.message });
      }
    } finally {
      setIsLoggingOut(false);
    }
  }, [isLoggingOut, router]);

  return {
    user,
    isCheckingSession,
    isLoggingOut,
    logout,
  };
}
