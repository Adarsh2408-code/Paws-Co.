export const colors = {
  canvas: '#E8E5DB',
  surface: '#F7F5ED',
  subtle: '#EFECE3',
  primary: '#252E36',
  mutedInk: '#77776F',
  border: '#CFCAC0',
  accent: '#A88D58',
  success: '#3E6B48',
  warning: '#9A6B2F',
  error: '#9E3B33',
  white: '#F7F5ED',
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
  xs: 2,
  sm: 4,
  md: 8,
  pill: 999,
} as const;

export const typography = {
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700' as const,
    color: colors.primary,
    letterSpacing: -0.3,
  },
  heading: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700' as const,
    color: colors.primary,
    letterSpacing: -0.2,
  },
  subheading: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600' as const,
    color: colors.primary,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400' as const,
    color: colors.primary,
  },
  bodyMuted: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '400' as const,
    color: colors.mutedInk,
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500' as const,
    color: colors.mutedInk,
  },
  micro: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600' as const,
    color: colors.mutedInk,
  },
} as const;

export const touchTarget = {
  minWidth: 44,
  minHeight: 44,
} as const;

export const border = {
  hairline: {
    borderWidth: 1,
    borderColor: colors.border,
  },
} as const;

/**
 * Formats an integer amount in paise to an INR currency string.
 * Example: 159900 -> "₹1,599"
 */
export function formatPaise(paise: number): string {
  const safePaise = Number.isFinite(paise) ? paise : 0;
  const rupees = Math.round(safePaise / 100);
  const formatted = rupees.toLocaleString('en-IN');
  return `₹${formatted}`;
}
