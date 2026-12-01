/**
 * Kestrel: HTTP :5000, HTTPS :5001.
 * Use the same host IP that Metro prints (e.g. `exp://10.245.94.253:8081` → `10.245.94.253` for the
 * API) when backend and `npx expo start` are on the same PC. A different `10.44.84.253` in ipconfig is
 * usually an old network — override if the API really runs on another machine:
 *   EXPO_PUBLIC_API_BASE_URL=https://10.44.84.253:5001/api/
 *
 * Follow: the app must call POST /api/Follows/{userId} with Authorization: Bearer <token>.
 * Opening the same URL in a browser issues GET (no token) and fails (405 / 401). "Referrer Policy" in
 * DevTools is normal; check the HTTP status for the real error.
 */
const rawBase =
  // process.env.EXPO_PUBLIC_API_BASE_URL?.trim() ||
  // "http://10.214.92.253:5000/api/";
  // process.env.EXPO_PUBLIC_API_BASE_URL?.trim() ||
  // "https://localhost:5001/api/";
  "http://10.214.92.253:5000/api/";

export const API_BASE_URL = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;
export const API_TIMEOUT = 10000;

/** Public share URL for posts (align with API when local). */
export const PUBLIC_POST_URL_BASE = API_BASE_URL;

/**
 * XMPP / Ejabberd host for MUC addresses (`room@conference.<host>`).
 * Keep in sync with server `Ejabberd:Host` (not the API URL).
 */
export const EJABBERD_XMPP_HOST = "170.64.207.157";

