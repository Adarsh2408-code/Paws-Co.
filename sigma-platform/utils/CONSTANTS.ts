/**
 * API base URL configured via environment variable.
 * Create a `.env` file from `.env.example` and set `EXPO_PUBLIC_API_BASE_URL`.
 * In non-development builds (`!__DEV__`), only HTTPS URLs are allowed.
 */
const envBase = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
const rawBase = envBase || (__DEV__ ? "http://localhost:5000/api/" : "");

if (!__DEV__ && (!rawBase || !rawBase.toLowerCase().startsWith("https://"))) {
  throw new Error(
    "EXPO_PUBLIC_API_BASE_URL must be configured with an HTTPS URL in production builds."
  );
}

export const API_BASE_URL = rawBase
  ? rawBase.endsWith("/")
    ? rawBase
    : `${rawBase}/`
  : "";
export const API_TIMEOUT = 10000;

