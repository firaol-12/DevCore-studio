import {
  apiClient,
  clearAuthSession,
  getRefreshToken,
  getStoredAuthUser,
  setAuthSession,
} from "@/lib/admin-api-client";
import type { EntityId } from "@/types/admin-models";

export interface AuthUser {
  id: EntityId;
  email: string;
  full_name?: string;
  role?: "admin" | "member" | string;
  is_active?: boolean;
  is_staff?: boolean;
  is_superuser?: boolean;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  access: string;
  refresh: string;
  user: AuthUser;
}

export async function getAuthMe(): Promise<AuthUser> {
  const response = await apiClient.get<{
    id?: EntityId;
    email?: string;
    full_name?: string;
    role?: string;
  }>("/api/admin/me/profile/");

  const stored = getStoredAuthUser();
  return {
    id: response.data.id ?? stored?.id ?? "",
    email: response.data.email ?? stored?.email ?? "",
    full_name: response.data.full_name ?? stored?.full_name,
    role: response.data.role ?? stored?.role ?? "member",
  };
}

export async function loginAuth(payload: LoginPayload): Promise<AuthUser> {
  const response = await apiClient.post<LoginResponse>(
    "/api/auth/login/",
    payload
  );
  const { access, refresh, user } = response.data;
  setAuthSession(access, refresh, user);
  return user;
}

export async function logoutAuth(): Promise<void> {
  const refresh = getRefreshToken();
  try {
    if (refresh) {
      await apiClient.post("/api/auth/logout/", { refresh });
    }
  } finally {
    clearAuthSession();
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  await apiClient.post("/api/auth/password-reset/", { email });
}

export async function confirmPasswordReset(payload: {
  uid: string;
  token: string;
  new_password: string;
}): Promise<void> {
  await apiClient.post("/api/auth/password-reset/confirm/", payload);
}
