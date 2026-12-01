import ApiClient from './ApiClient';
import type {
  LoginCredentials,
  AuthResponse,
  RegisterData,
  SendOtpData,
  VerifyOtpData,
  UserDetails,
  CompanyDetailUpsert,
  CompanyDetailDto,
  UserPreferencesDto,
  UserSessionDto
} from '../features/auth/types/auth.types';

const RestAuthService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await ApiClient.post<AuthResponse>('/Auth/login', credentials);
    if (!response.data?.accessToken) {
      throw new Error("Login response did not include an access token.");
    }
    return response.data;
  },

  async register(data: RegisterData): Promise<AuthResponse> {
    const response = await ApiClient.post<AuthResponse>('/Auth/register', data);
    return response.data;
  },

  /** Uses stored refresh token; prefer ApiClient 401 handling for normal flows. */
  async refreshWithToken(refreshToken: string): Promise<AuthResponse> {
    const response = await ApiClient.post<AuthResponse>('/Auth/refresh', { refreshToken });
    return response.data;
  },

  async sendOtp(data: SendOtpData): Promise<void> {
    await ApiClient.post('/Auth/send-otp', data);
  },

  async verifyOtp(data: VerifyOtpData): Promise<void> {
    await ApiClient.post('/Auth/verify-otp', data);
  },

  async forgotPassword(email: string): Promise<void> {
    await ApiClient.post('/Auth/forgot-password', { email });
  },

  async resetPasswordWithOtp(email: string, code: string, newPassword: string): Promise<void> {
    await ApiClient.post('/Auth/reset-password', { email, code, newPassword });
  },

  async updateUserDetailsMe(details: UserDetails): Promise<any> {
    const response = await ApiClient.post('/UserDetails/me', details);
    return response.data;
  },

  /** Partial update (PATCH) for fields supported by `PatchUserDetailCommand`. */
  async patchUserDetailsMe(body: Record<string, unknown>): Promise<void> {
    await ApiClient.patch('/UserDetails/me', body);
  },

  async registerEjabberd(credentials: { username: string; password: string }): Promise<any> {
    const response = await ApiClient.post('/Chat/register-ejabberd', credentials);
    return response.data;
  },

  async logout(): Promise<void> {
    await ApiClient.post('/Auth/logout', {});
  },

  /** Rotates security stamp so other sessions lose validity (and this device after token expiry). */
  async logoutAllSessions(): Promise<void> {
    await ApiClient.post('/Auth/logout-all', {});
  },

  async connectEjabberd(username: string, password: string): Promise<any> {
    const response = await ApiClient.post('/Chat/connect', { username, password });
    return response.data;
  },

  async getCurrentUser(): Promise<any> {
    const response = await ApiClient.get('/UserDetails/me');
    return response.data;
  },

  async getUserPreferencesMe(): Promise<UserPreferencesDto> {
    const response = await ApiClient.get<UserPreferencesDto>('/UserPreferences/me');
    return response.data;
  },

  async patchUserPreferencesMe(body: Partial<UserPreferencesDto>): Promise<UserPreferencesDto> {
    const response = await ApiClient.patch<UserPreferencesDto>('/UserPreferences/me', body);
    return response.data;
  },

  async getUserInterestsMe(): Promise<string[]> {
    const response = await ApiClient.get<string[]>('/UserPreferences/me/interests');
    return response.data;
  },

  async putUserInterestsMe(interestKeys: string[]): Promise<string[]> {
    const response = await ApiClient.put<string[]>('/UserPreferences/me/interests', { interestKeys });
    return response.data;
  },

  async getUserRoles(): Promise<string[]> {
    const response = await ApiClient.get<string[]>('/Identity/roles');
    return response.data;
  },

  async switchCurrentUserRoleForTesting(roleName: "SigmaGeneral" | "SigmaGold" | "SigmaEnterprise"): Promise<{ role: string }> {
    const response = await ApiClient.put<{ role: string }>('/Identity/self-role', { roleName });
    return response.data;
  },

  async getCurrentCompanyDetail(): Promise<CompanyDetailDto> {
    const response = await ApiClient.get<CompanyDetailDto>('/CompanyDetails/me');
    return response.data;
  },

  async getCompanyDetailByUserId(userId: string): Promise<CompanyDetailDto> {
    const response = await ApiClient.get<CompanyDetailDto>(`/CompanyDetails/${userId}`);
    return response.data;
  },

  async createCompanyDetailMe(details: CompanyDetailUpsert): Promise<number> {
    const response = await ApiClient.post<number>('/CompanyDetails/me', {
      userName: details.userName,
      companyName: details.companyName,
      legalName: details.legalName ?? null,
      registrationNumber: details.registrationNumber ?? null,
      businessType: details.businessType ?? 6,
      industry: details.industry ?? null,
      country: details.country ?? null,
      location: details.location ?? null,
      businessAddress: details.businessAddress ?? null,
      contactEmail: details.contactEmail ?? null,
      contactPhone: details.contactPhone ?? null,
      websiteUrl: details.websiteUrl ?? null,
      bio: details.bio ?? null,
      ipAddress: details.ipAddress ?? null,
      planType: details.planType,
      isVerified: details.isVerified ?? false,
      isActive: details.isActive ?? true,
      isBan: details.isBan ?? false,
    });
    return response.data;
  },

  async patchCompanyDetailMe(details: CompanyDetailUpsert): Promise<void> {
    await ApiClient.patch('/CompanyDetails/me', {
      companyName: details.companyName,
      legalName: details.legalName ?? null,
      registrationNumber: details.registrationNumber ?? null,
      businessType: details.businessType ?? 6,
      industry: details.industry ?? null,
      country: details.country ?? null,
      location: details.location ?? null,
      businessAddress: details.businessAddress ?? null,
      contactEmail: details.contactEmail ?? null,
      contactPhone: details.contactPhone ?? null,
      websiteUrl: details.websiteUrl ?? null,
      bio: details.bio ?? null,
      ipAddress: details.ipAddress ?? null,
    });
  },

  async upsertCompanyDetailMe(details: CompanyDetailUpsert): Promise<void> {
    try {
      await RestAuthService.getCurrentCompanyDetail();
      await RestAuthService.patchCompanyDetailMe(details);
    } catch {
      await RestAuthService.createCompanyDetailMe(details);
    }
  },

  /** Requires auth. Verifies current password via ASP.NET Identity. */
  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await ApiClient.post("/Auth/change-password", { currentPassword, newPassword });
  },

  /** Requires auth. Sends forgot-password OTP to the signed-in user's email only. */
  async sendPasswordResetOtpForCurrentUser(): Promise<void> {
    await ApiClient.post("/Auth/me/password-reset-otp", {});
  },

  /** Requires auth. Same OTP verification as `/Auth/reset-password`, scoped to current user's email. */
  async confirmPasswordResetWithOtp(code: string, newPassword: string): Promise<void> {
    await ApiClient.post("/Auth/me/password-reset-otp/confirm", { code, newPassword });
  },

  /** Requires auth. Permanently deletes the signed-in account after password verification. */
  async deleteMyAccount(currentPassword: string): Promise<void> {
    await ApiClient.post("/UserDetails/me/delete-account", { currentPassword });
  },

  async getMySessions(): Promise<UserSessionDto[]> {
    const response = await ApiClient.get<UserSessionDto[]>("/Sessions/me");
    return Array.isArray(response.data) ? response.data : [];
  },

  async revokeSession(sessionId: string): Promise<void> {
    await ApiClient.delete(`/Sessions/${sessionId}`);
  },
};

export default RestAuthService;