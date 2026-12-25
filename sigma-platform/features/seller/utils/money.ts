export const PAWS_THEME = {
  canvas: "#E8E5DB",
  surface: "#F7F5ED",
  subtle: "#EFECE3",
  ink: "#252E36",
  muted: "#77776F",
  border: "#CFCAC0",
  accent: "#A88D58",
  success: "#3E6B48",
  warning: "#9A6B2F",
  error: "#9E3B33",
} as const;

/**
 * Format integer paise as Indian Rupees (e.g., 149900 -> "₹1,499.00").
 * Strictly avoids floating-point arithmetic for monetary math.
 */
export function formatPaiseToInr(paise: number): string {
  const safe = Math.trunc(Number.isFinite(paise) ? paise : 0);
  const sign = safe < 0 ? "-" : "";
  const abs = Math.abs(safe);
  const rupees = Math.floor(abs / 100);
  const rem = abs % 100;
  const formattedRupees = rupees.toLocaleString("en-IN");
  return rem === 0
    ? `${sign}₹${formattedRupees}`
    : `${sign}₹${formattedRupees}.${String(rem).padStart(2, "0")}`;
}

/**
 * Parse a user-entered Rupee string (e.g. "499.50") into integer paise (49950)
 * using string splitting so no binary float rounding bugs occur.
 */
export function parseInrToPaise(input: string): number | null {
  const cleaned = input.replace(/[₹,\s]/g, "").trim();
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }
  const [rupeePart, paisePart = ""] = cleaned.split(".");
  const rupees = Number.parseInt(rupeePart, 10);
  const paise = Number.parseInt(paisePart.padEnd(2, "0"), 10);
  if (!Number.isSafeInteger(rupees) || !Number.isSafeInteger(paise)) {
    return null;
  }
  return rupees * 100 + paise;
}
