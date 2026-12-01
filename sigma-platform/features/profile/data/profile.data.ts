import type {
  AccountSettingsSeed,
  ProfileScreenModel,
  ProfileSummary,
} from "../types/profile.types";

/** Replace with API-backed data in profileService when integrating */
export const profileSummary: ProfileSummary = {
  name: "Sigma Design Studio",
  bio: "Curating digital excellence and editorial aesthetics.",
  link: "linktree.ee/sigma_studio",
  posts: "142",
  followers: "18.4K",
  following: "892",
  avatarUrl: "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=400&q=80&auto=format&fit=crop",
};

export const profileScreenModel: ProfileScreenModel = {
  header: {
    title: "Profile",
    subtitle: "Creator Dashboard",
  },
  tabs: [
    { id: "posts", label: "Posts" },
    { id: "saved", label: "Saved" },
    { id: "tagged", label: "Tagged" },
  ],
  defaultActiveTabId: "posts",
  gridPlaceholders: Array.from({ length: 6 }, (_, i) => ({ id: `grid-${i}` })),
};

export const accountSettingsSeed: AccountSettingsSeed = {
  form: {
    fullName: "Sigma Design Studio",
    email: "hello@sigma.app",
    phone: "+1 (555) 010-2000",
    username: "sigma.studio",
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  },
  profileType: "Business",
  linkedAccounts: [
    { id: "acc-1", handle: "sigma.studio", isCurrent: true },
    { id: "acc-2", handle: "sigma.business", isCurrent: false },
  ],
  toggleDefaults: {
    "2fa-enabled": false,
    newsletters: true,
    promotions: false,
    "learning-reminders": true,
    "export-include-media": true,
    "export-include-messages": false,
  },
  addAccountLabel: "Add account",
};

/** Copy for generic settings detail rows (non-custom screens) */
export const settingsDetailFallbackSummaries: Record<string, string> = {
  "blocked-users": "Manage people you have blocked.",
  "data-permissions": "Control app permissions and data usage.",
  "marketing-preferences": "Control promotional communication.",
  "login-activity": "Review active and recent sessions.",
  billing: "Invoices, tax details and billing records.",
  orders: "Order and purchase history.",
  payouts: "Creator/business payout setup.",
  "my-courses": "Your active and completed courses.",
  "progress-certs": "Certificates and completion milestones.",
  downloads: "Manage downloaded offline content.",
  "learning-prefs": "Adjust learning behavior and reminders.",
  products: "Manage product catalogue.",
  "demo-booking": "Configure booking availability.",
  analytics: "View audience and conversion insights.",
  monetization: "Manage income and monetization options.",
  "help-center": "Access help docs and guides.",
  "contact-support": "Raise support requests.",
  terms: "Review terms of service.",
  "privacy-policy": "Review privacy policy details.",
};

export const learningPreferenceDisplay = {
  playback: { label: "Default playback speed", value: "1x" },
  subtitles: { label: "Subtitle preferences", value: "English" },
};

/** Generic copy for settings detail fallback panels */
export const settingsDetailGenericCopy = {
  fallbackMessage: "Configure this setting from here.",
  rowExplore: "Open setting controls",
  rowData: "Review linked data",
};
