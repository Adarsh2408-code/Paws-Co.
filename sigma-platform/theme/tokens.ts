/**
 * Paws-Co. Warm Flat Editorial Design System Tokens
 *
 * Rules:
 * - Zero gradients, glassmorphism, neon glows, or heavy blurred shadows.
 * - Use solid fills and crisp 1px borders.
 * - Touch targets must be >= 44x44 dp.
 * - Always store money as integer paise and format via formatPaise().
 */

export const colors = {
  canvas: "#E8E5DB",
  surface: "#F7F5ED",
  subtle: "#EFECE3",
  primaryInk: "#252E36",
  mutedInk: "#77776F",
  border: "#CFCAC0",
  accent: "#A88D58",
  success: "#3E6B48",
  warning: "#9A6B2F",
  error: "#9E3B33",
  inverseInk: "#F7F5ED",
  backdrop: "rgba(37, 46, 54, 0.55)",
  transparent: "transparent",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  none: 0,
  sm: 2,
  md: 4,
  pill: 999,
} as const;

export const borders = {
  hairline: 1,
  active: 2,
} as const;

export const touchTarget = {
  minHeight: 44,
  minWidth: 44,
} as const;

export const typography = {
  eyebrow: {
    fontSize: 11,
    fontWeight: "700" as const,
    letterSpacing: 1.4,
    textTransform: "uppercase" as const,
    color: colors.accent,
  },
  display: {
    fontSize: 28,
    fontWeight: "700" as const,
    letterSpacing: -0.4,
    color: colors.primaryInk,
  },
  title: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: colors.primaryInk,
  },
  heading: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: colors.primaryInk,
  },
  body: {
    fontSize: 14,
    fontWeight: "400" as const,
    lineHeight: 20,
    color: colors.primaryInk,
  },
  bodyStrong: {
    fontSize: 14,
    fontWeight: "600" as const,
    lineHeight: 20,
    color: colors.primaryInk,
  },
  caption: {
    fontSize: 12,
    fontWeight: "400" as const,
    lineHeight: 16,
    color: colors.mutedInk,
  },
  label: {
    fontSize: 12,
    fontWeight: "600" as const,
    color: colors.primaryInk,
  },
  price: {
    fontSize: 15,
    fontWeight: "700" as const,
    fontVariant: ["tabular-nums"] as ("tabular-nums")[],
    color: colors.primaryInk,
  },
} as const;

export const tokens = {
  colors,
  spacing,
  radii,
  borders,
  touchTarget,
  typography,
} as const;

/**
 * Format integer paise as Indian Rupees (e.g. 149900 -> "₹1,499", 149950 -> "₹1,499.50").
 * Strictly integer math — never mixes floating point with currency amounts.
 */
export function formatPaise(paise: number): string {
  const safe = Math.trunc(Number.isFinite(paise) ? paise : 0);
  const sign = safe < 0 ? "-" : "";
  const abs = Math.abs(safe);
  const rupees = Math.floor(abs / 100);
  const remainder = abs % 100;
  const formattedRupees = rupees.toLocaleString("en-IN");
  if (remainder === 0) {
    return `${sign}₹${formattedRupees}`;
  }
  return `${sign}₹${formattedRupees}.${String(remainder).padStart(2, "0")}`;
}

/**
 * Parse a user-entered Rupee string (e.g. "599.50") into integer paise (59950).
 */
export function parseRupeesToPaise(input: string): number | null {
  const cleaned = input.replace(/[₹,\s]/g, "").trim();
  if (!cleaned) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [rupeePart, paisePart = ""] = cleaned.split(".");
  const rupees = Number.parseInt(rupeePart, 10);
  const paise = Number.parseInt(paisePart.padEnd(2, "0"), 10);
  if (!Number.isSafeInteger(rupees) || !Number.isSafeInteger(paise)) return null;
  return rupees * 100 + paise;
}
