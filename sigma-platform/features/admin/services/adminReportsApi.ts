import ApiClient from "../../../services/ApiClient";

export type ReportDto = {
  id: number;
  reporterUserId: string;
  targetType: number;
  targetId: string;
  reason: string;
  details?: string | null;
  status: number;
  severity: number;
  created: string;
};

/** GET /Reports — optional targetType filter (e.g. 2 = Post). */
export async function fetchReports(params?: { targetType?: number; take?: number }): Promise<ReportDto[]> {
  const res = await ApiClient.get<ReportDto[]>("/Reports", {
    params: {
      targetType: params?.targetType,
      take: params?.take ?? 100,
    },
  });
  return Array.isArray(res.data) ? res.data : [];
}
