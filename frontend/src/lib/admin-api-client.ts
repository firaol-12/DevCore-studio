import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

// Same normalization as lib/api-client.ts: no trailing slash, no trailing "/api".
const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "")
  .trim()
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

export const isApiBaseConfigured = Boolean(API_BASE_URL);

const REFRESH_STORAGE_KEY = "cms_refresh_token";
const USER_STORAGE_KEY = "cms_auth_user";

export interface StoredAuthUser {
  id: number | string;
  email: string;
  full_name?: string;
  role?: "admin" | "member" | string;
}

let accessTokenMemory: string | null = null;
let refreshInFlight: Promise<string> | null = null;

export function getAccessToken(): string | null {
  return accessTokenMemory;
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(REFRESH_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function getStoredAuthUser(): StoredAuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredAuthUser;
  } catch {
    return null;
  }
}

export function setAuthSession(
  access: string,
  refresh: string,
  user: StoredAuthUser
): void {
  accessTokenMemory = access;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(REFRESH_STORAGE_KEY, refresh);
      window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } catch {
      // Ignore storage quota errors
    }
  }
}

export function clearAuthSession(): void {
  accessTokenMemory = null;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(REFRESH_STORAGE_KEY);
      window.localStorage.removeItem(USER_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
}

export interface ApiErrorInfo {
  message: string;
  status: number | null;
  isNetworkOrMissingRoute: boolean;
  fieldErrors?: Record<string, string[]>;
  currentRevision?: number;
  rawData?: Record<string, unknown>;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL || undefined,
  timeout: 12000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

async function refreshAccessToken(): Promise<string> {
  if (refreshInFlight) return refreshInFlight;

  const refresh = getRefreshToken();
  if (!refresh) {
    throw new Error("No refresh token available");
  }

  refreshInFlight = axios
    .post<{ access: string }>(
      `${API_BASE_URL}/api/auth/refresh/`,
      { refresh },
      {
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        timeout: 12000,
      }
    )
    .then((res) => {
      accessTokenMemory = res.data.access;
      return res.data.access;
    })
    .catch((err) => {
      clearAuthSession();
      throw err;
    })
    .finally(() => {
      refreshInFlight = null;
    });

  return refreshInFlight;
}

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (accessTokenMemory) {
    config.headers.Authorization = `Bearer ${accessTokenMemory}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    if (!originalRequest) {
      return Promise.reject(error);
    }

    const url = originalRequest.url ?? "";
    const isAuthEndpoint =
      url.includes("/api/auth/login/") ||
      url.includes("/api/auth/refresh/") ||
      url.includes("/api/auth/password-reset/");

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !isAuthEndpoint &&
      getRefreshToken()
    ) {
      originalRequest._retry = true;
      try {
        const newAccess = await refreshAccessToken();
        originalRequest.headers.Authorization = `Bearer ${newAccess}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export function normalizeApiError(error: unknown): ApiErrorInfo {
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<Record<string, unknown>>;
    const status = axiosError.response?.status ?? null;
    const data = axiosError.response?.data;

    // Network error (backend offline) or 404 when no backend route exists
    const isNetworkOrMissingRoute =
      !axiosError.response ||
      axiosError.code === "ERR_NETWORK" ||
      axiosError.code === "ECONNREFUSED";

    if (data && typeof data === "object") {
      const detail =
        typeof data.detail === "string"
          ? data.detail
          : typeof data.message === "string"
            ? data.message
            : null;

      const currentRevision =
        typeof data.current_revision === "number"
          ? data.current_revision
          : undefined;

      const fieldErrors: Record<string, string[]> = {};
      for (const [key, val] of Object.entries(data)) {
        if (Array.isArray(val) && val.every((v) => typeof v === "string")) {
          fieldErrors[key] = val;
        }
      }

      const firstFieldError = Object.values(fieldErrors)[0]?.[0];

      return {
        message:
          detail ??
          firstFieldError ??
          axiosError.message ??
          "Unable to reach the backend service.",
        status,
        isNetworkOrMissingRoute,
        fieldErrors:
          Object.keys(fieldErrors).length > 0 ? fieldErrors : undefined,
        currentRevision,
        rawData: data,
      };
    }

    return {
      message: !axiosError.response
        ? "Backend API is unreachable. Verify NEXT_PUBLIC_API_BASE_URL and ensure the backend is running."
        : axiosError.message || `Request failed with status ${status}`,
      status,
      isNetworkOrMissingRoute,
    };
  }

  return {
    message:
      error instanceof Error
        ? error.message
        : "An unexpected error occurred.",
    status: null,
    isNetworkOrMissingRoute: false,
  };
}
