import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import ApiClient from './ApiClient';
import type { WishlistItemDto } from '../types/marketplace';

export const wishlistKeys = {
  all: ['wishlist'] as const,
  list: () => [...wishlistKeys.all, 'list'] as const,
};

export const wishlistApi = {
  async getWishlist(): Promise<WishlistItemDto[]> {
    const response = await ApiClient.get<WishlistItemDto[]>('/api/wishlist');
    return Array.isArray(response.data) ? response.data : [];
  },

  async addItem(productId: string): Promise<WishlistItemDto> {
    const response = await ApiClient.post<WishlistItemDto>('/api/wishlist', { productId });
    return response.data;
  },

  async removeItem(productId: string): Promise<void> {
    await ApiClient.delete(`/api/wishlist/${productId}`);
  },
};

export function useWishlist(enabled = true) {
  return useQuery({
    queryKey: wishlistKeys.list(),
    queryFn: () => wishlistApi.getWishlist(),
    enabled,
  });
}

export function useToggleWishlist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ productId, isWishlisted }: { productId: string; isWishlisted: boolean }) => {
      if (isWishlisted) {
        await wishlistApi.removeItem(productId);
        return { productId, isWishlisted: false };
      }
      await wishlistApi.addItem(productId);
      return { productId, isWishlisted: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: wishlistKeys.all });
    },
  });
}
