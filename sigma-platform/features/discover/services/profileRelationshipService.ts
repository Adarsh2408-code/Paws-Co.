import ApiClient from "../../../services/ApiClient";

export type MutualConnection = {
  userId: string;
  userName: string;
  fullName: string;
  profileImage?: string | null;
};

export type UserEmployment = {
  companyDetailId: number;
  companyName: string;
  companyLogoUrl?: string | null;
  role: string;
  title?: string | null;
  isActive: boolean;
};

export type CompanyTeamMemberPublic = {
  userId: string;
  userName: string;
  fullName: string;
  profileImage?: string | null;
  role: string;
  title?: string | null;
};

export async function getMutualConnections(userId: string): Promise<MutualConnection[]> {
  const response = await ApiClient.get<MutualConnection[]>(`/Follows/${userId}/mutual`);
  return Array.isArray(response.data) ? response.data : [];
}

export async function getUserEmployment(userId: string): Promise<UserEmployment[]> {
  const response = await ApiClient.get<UserEmployment[]>(`/CompanyMembers/user/${userId}`);
  return Array.isArray(response.data) ? response.data : [];
}

export async function getPublicCompanyTeam(companyDetailId: number): Promise<CompanyTeamMemberPublic[]> {
  const response = await ApiClient.get<CompanyTeamMemberPublic[]>(
    `/CompanyMembers/${companyDetailId}/public-team`,
  );
  return Array.isArray(response.data) ? response.data : [];
}
