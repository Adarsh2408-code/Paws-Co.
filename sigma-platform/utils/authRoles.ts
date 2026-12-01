import type { AuthUser } from "../features/auth/types/auth.types";

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const atobFn = typeof globalThis.atob === "function" ? globalThis.atob.bind(globalThis) : null;
    if (!atobFn) return null;
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const json = atobFn(padded);
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function toStringArray(value: unknown): string[] {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.filter((v): v is string => typeof v === "string").map((v) => v.trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    return value
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
}

export function getAuthRoles(user: AuthUser | null, token: string | null): string[] {
  const roles = new Set<string>();

  const addRole = (value: string) => {
    const role = value.trim().toLowerCase();
    if (role) roles.add(role);
  };

  for (const role of toStringArray(user?.roles)) addRole(role);
  for (const role of toStringArray(user?.role)) addRole(role);

  if (token) {
    const payload = decodeJwtPayload(token);
    const tokenRoles = [
      ...toStringArray(payload?.role),
      ...toStringArray(payload?.roles),
      ...toStringArray(payload?.["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"]),
    ];
    for (const role of tokenRoles) addRole(role);
  }

  return Array.from(roles);
}

export function isAdminUser(user: AuthUser | null, token: string | null): boolean {
  return getAuthRoles(user, token).includes("admin");
}

export function isModeratorUser(user: AuthUser | null, token: string | null): boolean {
  const roles = getAuthRoles(user, token);
  return roles.includes("moderator") || roles.includes("mod");
}
