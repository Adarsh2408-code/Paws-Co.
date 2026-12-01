export type AuthUser = {
  id: string;
  name: string;
  email: string;
  username: string;
  role?: string | null;
  roles?: string[] | null;
  fullName?: string;
  userName?: string;
  bio?: string | null;
  profileImage?: string | null;
  profileId?: number;
  planType?: number;
  accountTier?: "general" | "gold" | "enterprise";
  websiteUrl?: string | null;
  linkedInUrl?: string | null;
  twitterUrl?: string | null;
  instagramUrl?: string | null;
  accountType?: number;
  isVerified?: boolean;
};

export type ProfileSetupStep = 1 | 2;

export type Interest = {
  id: string;
  name: string;
  icon: string;
};

export type LoginCredentials = {
  email: string;
  password: string;
  twoFactorCode?: string | null;
  twoFactorRecoveryCode?: string | null;
};

export type RegisterData = {
  username: string;
  email: string;
  password: string;
};

export type SendOtpData = {
  email: string;
};

export type VerifyOtpData = {
  email: string;
  code: string;
};

export type AuthResponse = {
  tokenType: string;
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
};

export type UserDetails = {
  userId: string | null;
  userName: string;
  fullName: string;
  dateOfBirth: string | null;
  gender: number;
  country: string | null;
  location: string | null;
  ipAddress: string | null;
  bio: string | null;
  title: string | null;
  planType: number;
  isActive: boolean;
  isBan: boolean;
  profileImage?: string | null;
  websiteUrl?: string | null;
  linkedInUrl?: string | null;
  twitterUrl?: string | null;
  instagramUrl?: string | null;
};

export type UserSessionDto = {
  id: string;
  clientDeviceId: string | null;
  deviceLabel: string | null;
  ipAddress: string | null;
  createdUtc: string;
  lastSeenUtc: string;
};

export type UserPreferencesDto = {
  darkMode: boolean;
  activityStatusVisible: boolean;
  pushNotificationsEnabled: boolean;
  emailNotificationsEnabled: boolean;
  messageNotificationsEnabled: boolean;
  language: string | null;
  timeZoneId: string | null;
  theme: string | null;
};

export type EnterpriseBusinessProfile = {
  businessName: string;
  legalEntityName: string;
  businessEmail: string;
  businessPhone: string;
  website: string;
  registrationNumber: string;
  taxId: string;
  industry: string;
  businessCountry: string;
  businessCity: string;
  businessAddress: string;
  contactPersonName: string;
  contactPersonRole: string;
  complianceAccepted: boolean;
};

export type CompanyDetailUpsert = {
  userName: string;
  companyName: string;
  legalName?: string;
  registrationNumber?: string;
  industry?: string;
  country?: string;
  location?: string;
  businessAddress?: string;
  contactEmail?: string;
  contactPhone?: string;
  websiteUrl?: string;
  bio?: string;
  ipAddress?: string;
  planType: number;
  isVerified?: boolean;
  isActive?: boolean;
  isBan?: boolean;
  businessType?: number;
};

export type CompanyDetailDto = {
  id: number;
  userId: string;
  userName: string;
  companyName: string;
  legalName?: string | null;
  registrationNumber?: string | null;
  businessType: number;
  industry?: string | null;
  country?: string | null;
  location?: string | null;
  businessAddress?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  websiteUrl?: string | null;
  bio?: string | null;
  logoUrl?: string | null;
  planType: number;
  isVerified: boolean;
  isActive: boolean;
  isBan: boolean;
};
