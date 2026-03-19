import { clearAuth, getRefreshToken, getToken, setToken } from "./auth";
import type { ApiResponse } from "./types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// Tracks whether a refresh is already in-flight to prevent parallel refresh calls
let refreshPromise: Promise<string | null> | null = null;

async function tryRefresh(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refreshToken = getRefreshToken();
    if (!refreshToken) return null;

    try {
      const res = await fetch(`${BASE_URL}/api/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
      if (!res.ok) return null;
      const body = await res.json();
      if (!body.success || !body.data?.access_token) return null;
      const newToken: string = body.data.access_token;
      setToken(newToken);
      return newToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });

  if (res.status === 401) {
    // Auth endpoints must never trigger a redirect — surface the server error directly
    // (e.g. "Invalid email or password" on /login, "Invalid refresh token" on /refresh)
    const isAuthEndpoint = path.startsWith("/api/auth/");
    if (isAuthEndpoint) {
      const body: ApiResponse<T> = await res.json();
      throw new ApiError(res.status, body.message ?? "An error occurred");
    }

    // For protected endpoints, attempt a silent token refresh then retry
    const newToken = await tryRefresh();

    if (newToken) {
      const retryHeaders = { ...headers, Authorization: `Bearer ${newToken}` };
      const retryRes = await fetch(`${BASE_URL}${path}`, {
        ...options,
        headers: retryHeaders,
      });

      if (retryRes.status === 401) {
        clearAuth();
        if (typeof window !== "undefined") window.location.href = "/login";
        throw new ApiError(401, "Session expired");
      }

      if (retryRes.status === 204) return undefined as unknown as T;
      const retryBody: ApiResponse<T> = await retryRes.json();
      if (!retryRes.ok || !retryBody.success) {
        throw new ApiError(retryRes.status, retryBody.message ?? "An error occurred");
      }
      return retryBody.data as T;
    }

    // Refresh failed — force logout
    clearAuth();
    if (typeof window !== "undefined") window.location.href = "/login";
    throw new ApiError(401, "Session expired");
  }

  // 204 No Content
  if (res.status === 204) return undefined as unknown as T;

  const body: ApiResponse<T> = await res.json();

  if (!res.ok || !body.success) {
    throw new ApiError(res.status, body.message ?? "An error occurred");
  }

  return body.data as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path, { method: "GET" }),

  post: <T>(path: string, data: unknown) =>
    request<T>(path, { method: "POST", body: JSON.stringify(data) }),

  patch: <T>(path: string, data: unknown) =>
    request<T>(path, { method: "PATCH", body: JSON.stringify(data) }),

  delete: (path: string) => request<void>(path, { method: "DELETE" }),
};

export { ApiError };
