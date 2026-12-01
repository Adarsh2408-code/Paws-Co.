import type { AuthUser } from "../features/auth/types/auth.types";

export type AccountTier = "general" | "gold" | "enterprise";

const rank: Record<AccountTier, number> = {
  general: 1,
  gold: 2,
  enterprise: 3,
};

export function planTypeToTier(planType?: number): AccountTier {
  if (planType === 4) return "enterprise";
  if (planType === 3) return "gold";
  return "general";
}

export function resolveUserTier(user: AuthUser | null): AccountTier {
  if (!user) return "general";
  if (user.accountTier) return user.accountTier;
  return planTypeToTier(user.planType);
}

export function hasTier(userTier: AccountTier, minTier: AccountTier): boolean {
  return rank[userTier] >= rank[minTier];
}
