import type { AuthUser } from "../types/auth.types";
import { planTypeToTier } from "../../../utils/accountTier";

/** Maps `/UserDetails/me` JSON to `AuthUser` (IDs and names vary by serializer casing). */
export function mapApiUserToAuth(api: Record<string, unknown> | null | undefined): AuthUser {
  if (!api || typeof api !== "object") {
    return { id: "", name: "User", email: "", username: "" };
  }
  const userId = String(api.id ?? api.userId ?? "");
  const userName = String(api.userName ?? api.username ?? "");
  const fullName = String(api.fullName ?? api.name ?? (userName || "User"));
  return {
    id: userId,
    name: fullName,
    email: String(api.email ?? ""),
    username: userName,
    fullName: api.fullName != null ? String(api.fullName) : fullName,
    userName: api.userName != null ? String(api.userName) : userName || undefined,
    bio: api.bio != null ? String(api.bio) : null,
    profileImage: api.profileImage != null ? String(api.profileImage) : null,
    profileId: typeof api.profileId === "number" ? api.profileId : undefined,
    planType: typeof api.planType === "number" ? api.planType : undefined,
    accountTier:
      api.accountTier != null
        ? (String(api.accountTier).toLowerCase() as AuthUser["accountTier"])
        : planTypeToTier(typeof api.planType === "number" ? api.planType : undefined),
    websiteUrl: api.websiteUrl != null ? String(api.websiteUrl) : null,
    linkedInUrl: api.linkedInUrl != null ? String(api.linkedInUrl) : null,
    twitterUrl: api.twitterUrl != null ? String(api.twitterUrl) : null,
    instagramUrl: api.instagramUrl != null ? String(api.instagramUrl) : null,
    accountType: typeof api.accountType === "number" ? api.accountType : undefined,
    isVerified: typeof api.isVerified === "boolean" ? api.isVerified : undefined,
  };
}
