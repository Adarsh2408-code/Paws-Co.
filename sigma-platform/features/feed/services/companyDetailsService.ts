import ApiClient from "../../../services/ApiClient";

export async function isBusinessAccountUser(userId?: string): Promise<boolean> {
  if (!userId) return false;
  try {
    await ApiClient.get(`/CompanyDetails/${userId}`);
    return true;
  } catch {
    return false;
  }
}
