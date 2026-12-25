import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { AuthTokenResponse } from "../types/api";

const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api").trim();
export const API_BASE_URL = rawBaseUrl.endsWith("/") ? rawBaseUrl.slice(0, -1) : rawBaseUrl;

const ACCESS_TOKEN_KEY = "pawsco_portal_access_token";
const REFRESH_TOKEN_KEY = "pawsco_portal_refresh_token";
const USER_EMAIL_KEY = "pawsco_portal_email";

export const tokenStorage = {
  getAccessToken: () => localStorage.getItem(ACCESS_TOKEN_KEY),
  getRefreshToken: () => localStorage.getItem(REFRESH_TOKEN_KEY),
  getEmail: () => localStorage.getItem(USER_EMAIL_KEY),
  saveSession: (tokens: AuthTokenResponse, email?: string) => {
    localStorage.setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
    if (tokens.refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
    }
    if (email) {
      localStorage.setItem(USER_EMAIL_KEY, email);
    }
  },
  clear: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_EMAIL_KEY);
  },
};

function unwrapApiEnvelope<T>(payload: T): T {
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (obj.succeeded === true && "data" in obj) {
      return obj.data as T;
    }
  }
  return payload;
}

type RetryableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

let refreshPromise: Promise<string | null> | null = null;
let onUnauthorized: (() => void) | null = null;

export function registerUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

async function rotateRefreshToken(): Promise<string | null> {
  const refreshToken = tokenStorage.getRefreshToken();
  if (!refreshToken) return null;

  try {
    const { data } = await axios.post<AuthTokenResponse>(
      `${API_BASE_URL}/Auth/refresh`,
      { refreshToken },
      { headers: { "Content-Type": "application/json" } }
    );
    const unwrapped = unwrapApiEnvelope(data);
    if (!unwrapped?.accessToken) return null;
    tokenStorage.saveSession(unwrapped);
    return unwrapped.accessToken;
  } catch {
    return null;
  }
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const token = tokenStorage.getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    response.data = unwrapApiEnvelope(response.data);
    return response;
  },
  async (error: AxiosError) => {
    const original = error.config as RetryableConfig | undefined;
    const status = error.response?.status;
    const url = (original?.url ?? "").toLowerCase();

    const skipsRefresh =
      url.includes("/auth/login") ||
      url.includes("/auth/refresh") ||
      url.includes("/auth/register");

    if (status === 401 && original && !original._retry && !skipsRefresh) {
      original._retry = true;
      if (!refreshPromise) {
        refreshPromise = rotateRefreshToken().finally(() => {
          refreshPromise = null;
        });
      }
      const nextToken = await refreshPromise;
      if (nextToken) {
        original.headers.Authorization = `Bearer ${nextToken}`;
        return apiClient.request(original);
      }
      tokenStorage.clear();
      onUnauthorized?.();
    } else if (status === 401 && !skipsRefresh) {
      tokenStorage.clear();
      onUnauthorized?.();
    }

    return Promise.reject(error);
  }
);

export function extractErrorMessage(err: unknown, fallback = "Request failed."): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { detail?: string; title?: string; message?: string } | string | undefined;
    if (typeof data === "string" && data.trim()) return data;
    if (data && typeof data === "object") {
      if (data.detail) return data.detail;
      if (data.title) return data.title;
      if (data.message) return data.message;
    }
    return err.message || fallback;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}
