import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ApiClient from "./ApiClient";
import type { WishlistItemDto, WishlistToggleResult } from "../types/marketplace";

export const wishlistKeys = {
  all: ["wishlist"] as const,
};

export const wishlistApi = {
  async getWishlist(): Promise<WishlistItemDto[]> {
    const { data } = await ApiClient.get<WishlistItemDto[]>("wishlist");
    return Array.isArray(data) ? data : [];
  },

  async toggle(productId: number): Promise<WishlistToggleResult> {
    const { data } = await ApiClient.post<WishlistToggleResult>("wishlist", { productId });
    return data;
  },

  async remove(productId: number): Promise<void> {
    await ApiClient.delete(`wishlist/${productId}`);
  },
};

export function useWishlistQuery(enabled: boolean) {
  return useQuery({
    queryKey: wishlistKeys.all,
    queryFn: () => wishlistApi.getWishlist(),
    enabled,
  });
}

export function useToggleWishlistMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (productId: number) => wishlistApi.toggle(productId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: wishlistKeys.all }),
  });
}

export function useRemoveWishlistMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (productId: number) => wishlistApi.remove(productId),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: wishlistKeys.all }),
  });
}
