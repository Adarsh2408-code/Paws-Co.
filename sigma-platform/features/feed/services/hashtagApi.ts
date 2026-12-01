import ApiClient from "../../../services/ApiClient";

export type HashtagDto = {
  id: number;
  name: string;
  normalizedName: string;
  usageCount: number;
};

/** GET /Hashtags — search (optional) and take (1–100). Trending: search empty, high take. */
export async function searchHashtags(params: { search?: string; take?: number }): Promise<HashtagDto[]> {
  const res = await ApiClient.get<HashtagDto[]>("/Hashtags", {
    params: {
      search: params.search?.trim() || undefined,
      take: params.take ?? 20,
    },
  });
  return Array.isArray(res.data) ? res.data : [];
}
