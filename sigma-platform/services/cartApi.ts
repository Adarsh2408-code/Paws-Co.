import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ApiClient from "./ApiClient";
import { guestCartStore } from "./guestCartStore";
import type {
  CartSummaryDto,
  GuestCartItem,
  MergeCartItemRequest,
} from "../types/marketplace";

export const cartKeys = {
  server: (couponCode?: string) => ["cart", "server", couponCode ?? ""] as const,
  guest: ["cart", "guest"] as const,
  count: ["cart", "count"] as const,
};

export const cartApi = {
  async getCart(couponCode?: string): Promise<CartSummaryDto> {
    const params = couponCode?.trim() ? { couponCode: couponCode.trim() } : undefined;
    const { data } = await ApiClient.get<CartSummaryDto>("Cart", { params });
    return data;
  },

  async addItem(variantId: number, quantity: number): Promise<void> {
    await ApiClient.post("Cart/items", { variantId, quantity });
  },

  async updateItem(variantId: number, quantity: number): Promise<void> {
    await ApiClient.patch(`Cart/items/${variantId}`, { quantity });
  },

  async removeItem(variantId: number): Promise<void> {
    await ApiClient.delete(`Cart/items/${variantId}`);
  },

  /**
   * Merges any locally stored guest cart items into the authenticated user's cart
   * via POST /api/cart/merge, then clears AsyncStorage on success.
   */
  async mergeGuestCartOnLogin(): Promise<number> {
    const guestItems = await guestCartStore.getItems();
    if (guestItems.length === 0) return 0;

    const payload: MergeCartItemRequest[] = guestItems.map((item) => ({
      variantId: item.variantId,
      quantity: item.quantity,
    }));

    await ApiClient.post("cart/merge", payload);
    await guestCartStore.clear();
    return payload.length;
  },
};

export function useCartQuery(isAuthenticated: boolean, couponCode?: string) {
  return useQuery({
    queryKey: cartKeys.server(couponCode),
    queryFn: () => cartApi.getCart(couponCode),
    enabled: isAuthenticated,
  });
}

export function useGuestCartQuery() {
  return useQuery({
    queryKey: cartKeys.guest,
    queryFn: () => guestCartStore.getItems(),
  });
}

export function useCartItemCount(isAuthenticated: boolean): number {
  const serverCart = useCartQuery(isAuthenticated);
  const guestCart = useGuestCartQuery();

  if (isAuthenticated && serverCart.data) {
    return serverCart.data.groups.reduce(
      (total, group) =>
        total + group.items.reduce((groupSum, item) => groupSum + item.quantity, 0),
      0
    );
  }

  return (guestCart.data ?? []).reduce((sum, item) => sum + item.quantity, 0);
}

export function useAddToCartMutation(isAuthenticated: boolean) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (item: GuestCartItem) => {
      if (isAuthenticated) {
        await cartApi.addItem(item.variantId, item.quantity);
      } else {
        await guestCartStore.addItem(item);
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useUpdateCartItemMutation(isAuthenticated: boolean) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ variantId, quantity }: { variantId: number; quantity: number }) => {
      if (isAuthenticated) {
        await cartApi.updateItem(variantId, quantity);
      } else {
        await guestCartStore.updateQuantity(variantId, quantity);
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}

export function useRemoveCartItemMutation(isAuthenticated: boolean) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (variantId: number) => {
      if (isAuthenticated) {
        await cartApi.removeItem(variantId);
      } else {
        await guestCartStore.removeItem(variantId);
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
  });
}
