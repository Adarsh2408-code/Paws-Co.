import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { API_BASE_URL, API_TIMEOUT } from '../utils/CONSTANTS';
import { AuthStorage } from '../utils/AuthStorage';
import type { AuthResponse } from '../features/auth/types/auth.types';

type RetryableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

const ApiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshInFlight: Promise<string | null> | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

/** Registers a callback invoked when token refresh fails and stored credentials are cleared. */
export function setOnUnauthorizedCallback(cb: (() => void) | null): void {
  onUnauthorizedCallback = cb;
}

async function handleAuthFailure(): Promise<void> {
  await AuthStorage.clear();
  onUnauthorizedCallback?.();
}

/** Unwraps `ApiResponse<T>` success bodies so callers still see raw `T` in `response.data`. */
function unwrapApiEnvelope<T = unknown>(data: T): T {
  if (!data || typeof data !== "object") return data;
  const o = data as Record<string, unknown>;
  if (o.succeeded === true && "data" in o) {
    return o.data as T;
  }
  return data;
}

function authPathSkipsRefresh(url?: string): boolean {
  if (!url) return false;
  const u = url.toLowerCase();
  return (
    u.includes('/auth/login') ||
    u.includes('/auth/register') ||
    u.includes('/auth/refresh') ||
    u.includes('/auth/send-otp') ||
    u.includes('/auth/verify-otp')
  );
}

async function refreshAccessToken(): Promise<string | null> {
  const refresh = await AuthStorage.getRefreshToken();
  if (!refresh) return null;
  try {
    const { data } = await axios.post<AuthResponse>(
      `${API_BASE_URL}Auth/refresh`,
      { refreshToken: refresh },
      { headers: { 'Content-Type': 'application/json' }, timeout: API_TIMEOUT }
    );
    await AuthStorage.saveToken(data.accessToken);
    if (data.refreshToken) {
      await AuthStorage.saveRefreshToken(data.refreshToken);
    }
    return data.accessToken;
  } catch {
    return null;
  }
}

// Add a request interceptor to add the auth token
ApiClient.interceptors.request.use(
  async (config) => {
    const token = await AuthStorage.getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // When the body is FormData, delete the Content-Type header so Axios
    // sets it automatically with the correct multipart/form-data boundary.
    if (config.data instanceof FormData) {
      const h = config.headers;
      if (h && typeof (h as { delete?: (k: string) => void }).delete === 'function') {
        (h as { delete: (k: string) => void }).delete('Content-Type');
      } else {
        delete (h as Record<string, unknown>)['Content-Type'];
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Success: unwrap standard ApiResponse envelope from API (items 39–40)
ApiClient.interceptors.response.use(
  (response) => {
    response.data = unwrapApiEnvelope(response.data);
    return response;
  },
  async (error: AxiosError) => {
    const original = error.config as RetryableConfig | undefined;
    const status = error.response?.status;

    if (status !== 401 || !original || original._retry) {
      if (status === 401) {
        await handleAuthFailure();
      }
      return Promise.reject(error);
    }

    if (authPathSkipsRefresh(original.url)) {
      await handleAuthFailure();
      return Promise.reject(error);
    }

    original._retry = true;

    if (!refreshInFlight) {
      refreshInFlight = refreshAccessToken().finally(() => {
        refreshInFlight = null;
      });
    }

    const newToken = await refreshInFlight;
    if (!newToken) {
      await handleAuthFailure();
      return Promise.reject(error);
    }

    original.headers.Authorization = `Bearer ${newToken}`;
    return ApiClient.request(original);
  }
);

export default ApiClient;
