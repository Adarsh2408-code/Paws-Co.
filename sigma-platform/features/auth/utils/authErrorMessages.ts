function firstValidationMessage(errors: unknown): string | null {
  if (!errors || typeof errors !== "object") return null;
  for (const v of Object.values(errors as Record<string, unknown>)) {
    if (Array.isArray(v) && v.length > 0 && typeof v[0] === "string") return v[0];
  }
  return null;
}

/** RFC 7807 ProblemDetails + ASP.NET validation shape */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  const e = error as { response?: { data?: Record<string, unknown> }; message?: string };
  const data = e?.response?.data;
  if (data && typeof data === "object") {
    const env = data as { succeeded?: boolean; message?: unknown; errorCode?: unknown };
    if (env.succeeded === false && typeof env.message === "string" && env.message.trim()) {
      return env.message;
    }
    const d = data.detail;
    if (typeof d === "string" && d.trim()) return d;
    const m = data.message;
    if (typeof m === "string" && m.trim()) return m;
    const t = data.title;
    if (typeof t === "string" && t.trim()) return t;
    const v = firstValidationMessage(data.errors);
    if (v) return v;
  }
  if (e?.message && String(e.message).trim()) return String(e.message);
  return fallback;
}

export function mapAuthErrorMessage(error: any, fallback: string): string {
  const raw =
    getApiErrorMessage(error, "") ||
    "";
  const normalized = String(raw).toLowerCase();

  if (normalized.includes("email") && (normalized.includes("taken") || normalized.includes("exists") || normalized.includes("already"))) {
    return "This email is already taken. Try logging in or use another email.";
  }

  if (
    (normalized.includes("username") || normalized.includes("user name")) &&
    (normalized.includes("taken") || normalized.includes("exists") || normalized.includes("already"))
  ) {
    return "This username is already taken. Please choose another one.";
  }

  if (
    (normalized.includes("username") || normalized.includes("user name")) &&
    (normalized.includes("invalid") || normalized.includes("not valid"))
  ) {
    return "Invalid username. Use 3-16 characters with letters, numbers, dots (.), and underscores (_).";
  }

  if (normalized.includes("password") && (normalized.includes("invalid") || normalized.includes("weak"))) {
    return "Password does not meet requirements. Use at least 8 chars with uppercase, lowercase, number, and special character.";
  }

  return raw ? String(raw) : fallback;
}
