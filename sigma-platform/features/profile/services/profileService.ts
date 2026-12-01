import {
  accountSettingsSeed,
  learningPreferenceDisplay,
  profileScreenModel,
  profileSummary,
  settingsDetailFallbackSummaries,
  settingsDetailGenericCopy,
} from "../data/profile.data";
import type {
  AccountSettingsSeed,
  ProfileScreenModel,
  ProfileSummary,
} from "../types/profile.types";
import RestAuthService from "../../../services/RestAuthService";

function pickStr(obj: Record<string, unknown>, ...keys: string[]): string {
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return "";
}

function pickBool(obj: Record<string, unknown>, ...keys: string[]): boolean | undefined {
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === "boolean") return v;
  }
  return undefined;
}

function pickAccountType(obj: Record<string, unknown>): number | undefined {
  const v = obj.accountType ?? obj.AccountType;
  return typeof v === "number" && Number.isFinite(v) ? v : undefined;
}

function subtitleForAccountType(accountType?: number): string {
  if (accountType === 2) return "Creator account";
  if (accountType === 3) return "Business account";
  return "Personal account";
}

/** Identity + UI shell from `/UserDetails/me` and optional `/CompanyDetails/me` (counts are placeholders). */
function mapMeToProfileSummaryShell(
  me: Record<string, unknown>,
  companyVerified: boolean,
): ProfileSummary {
  const userName = pickStr(me, "userName", "UserName");
  const fullName = pickStr(me, "fullName", "FullName");
  const bioRaw = pickStr(me, "bio", "Bio");
  const websiteUrl = pickStr(me, "websiteUrl", "WebsiteUrl");
  const accountType = pickAccountType(me);
  const isVerified = pickBool(me, "isVerified", "IsVerified");
  const profileImage = pickStr(me, "profileImage", "ProfileImage");

  const link =
    websiteUrl.length > 0
      ? websiteUrl.replace(/^https?:\/\//i, "")
      : userName.length > 0
        ? `@${userName}`
        : profileSummary.link;

  return {
    name: fullName || userName || profileSummary.name,
    bio: bioRaw.length > 0 ? bioRaw : "No bio added yet.",
    link,
    posts: "0",
    followers: "0",
    following: "0",
    connections: "0",
    accountType,
    isVerified: isVerified ?? false,
    companyVerified: companyVerified || undefined,
    avatarUrl: profileImage.length > 0 ? profileImage : profileSummary.avatarUrl,
    websiteUrl: websiteUrl.length > 0 ? websiteUrl : undefined,
    linkedInUrl: pickStr(me, "linkedInUrl", "LinkedInUrl") || undefined,
    twitterUrl: pickStr(me, "twitterUrl", "TwitterUrl") || undefined,
    instagramUrl: pickStr(me, "instagramUrl", "InstagramUrl") || undefined,
  };
}

export type ProfileBootstrap = {
  summary: ProfileSummary;
  screenModel: ProfileScreenModel;
};

/**
 * Single round-trip for profile shell: user detail + company verification + header subtitle.
 * Falls back to local seed when the user endpoint is unavailable.
 */
export async function getProfileBootstrap(): Promise<ProfileBootstrap> {
  try {
    const [meRaw, company] = await Promise.all([
      RestAuthService.getCurrentUser() as Promise<Record<string, unknown> | null | undefined>,
      RestAuthService.getCurrentCompanyDetail().catch(() => null),
    ]);

    const me = meRaw && typeof meRaw === "object" ? (meRaw as Record<string, unknown>) : null;
    if (!me) {
      return { summary: profileSummary, screenModel: profileScreenModel };
    }

    const companyVerified = Boolean(company && typeof company === "object" && (company as { isVerified?: boolean }).isVerified);
    const summary = mapMeToProfileSummaryShell(me, companyVerified);
    const at = summary.accountType;
    const screenModel: ProfileScreenModel = {
      ...profileScreenModel,
      header: {
        ...profileScreenModel.header,
        subtitle: subtitleForAccountType(at),
      },
    };
    return { summary, screenModel };
  } catch {
    return { summary: profileSummary, screenModel: profileScreenModel };
  }
}

export async function getProfileSummary(): Promise<ProfileSummary> {
  const { summary } = await getProfileBootstrap();
  return summary;
}

export async function getProfileScreenModel(): Promise<ProfileScreenModel> {
  const { screenModel } = await getProfileBootstrap();
  return screenModel;
}

export async function getAccountSettingsSeed(): Promise<AccountSettingsSeed> {
  return Promise.resolve(accountSettingsSeed);
}

export async function getSettingsDetailFallbackSummaries(): Promise<Record<string, string>> {
  return Promise.resolve(settingsDetailFallbackSummaries);
}

export async function getLearningPreferenceDisplay() {
  return Promise.resolve(learningPreferenceDisplay);
}

export async function getSettingsDetailResources() {
  return Promise.resolve({
    fallbackSummaries: settingsDetailFallbackSummaries,
    learningPrefs: learningPreferenceDisplay,
    genericCopy: settingsDetailGenericCopy,
  });
}
