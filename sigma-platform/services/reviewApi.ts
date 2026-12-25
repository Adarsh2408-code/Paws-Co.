import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ApiClient from "./ApiClient";
import type { CreateReviewRequest, ProductReviewDto } from "../types/marketplace";

export const reviewKeys = {
  byProduct: (productId: number) => ["reviews", "product", productId] as const,
};

export const reviewApi = {
  async listByProduct(productId: number, page = 1, pageSize = 20): Promise<ProductReviewDto[]> {
    const { data } = await ApiClient.get<ProductReviewDto[]>(`products/${productId}/reviews`, {
      params: { page, pageSize },
    });
    return Array.isArray(data) ? data : [];
  },

  async createReview(productId: number, payload: CreateReviewRequest): Promise<ProductReviewDto> {
    const { data } = await ApiClient.post<ProductReviewDto>(`products/${productId}/reviews`, payload);
    return data;
  },
};

export function useProductReviewsQuery(productId: number, enabled = true) {
  return useQuery({
    queryKey: reviewKeys.byProduct(productId),
    queryFn: () => reviewApi.listByProduct(productId),
    enabled: enabled && productId > 0,
  });
}

export function useCreateReviewMutation(productId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateReviewRequest) => reviewApi.createReview(productId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: reviewKeys.byProduct(productId) });
      void queryClient.invalidateQueries({ queryKey: ["catalog", "product"] });
    },
  });
}
