export type ProfileSummary = {
  name: string;
  bio: string;
  link: string;
  posts: string;
  followers: string;
  following: string;
  /** Accepted LinkedIn-style connections count */
  connections?: string;
  accountType?: number;
  isVerified?: boolean;
  /** Business page verified (company detail) */
  companyVerified?: boolean;
  /** Optional avatar URL; when absent UI shows placeholder */
  avatarUrl?: string;
  websiteUrl?: string;
  linkedInUrl?: string;
  twitterUrl?: string;
  instagramUrl?: string;
};

export type ProfileTab = {
  id: string;
  label: string;
};

export type ProfileScreenModel = {
  header: { title: string; subtitle: string };
  tabs: ProfileTab[];
  defaultActiveTabId: string;
  /** Grid placeholder tiles (IDs for list keys; extend with image URLs when API exists) */
  gridPlaceholders: { id: string }[];
};

export type LinkedAccount = {
  id: string;
  handle: string;
  isCurrent: boolean;
};

export type AccountSettingsForm = {
  fullName: string;
  email: string;
  phone: string;
  username: string;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

export type AccountSettingsSeed = {
  form: AccountSettingsForm;
  profileType: "User" | "Business" | "Mentor";
  linkedAccounts: LinkedAccount[];
  toggleDefaults: Record<string, boolean>;
  addAccountLabel: string;
};
