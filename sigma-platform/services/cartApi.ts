import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import ApiClient from './ApiClient';
import type {
  AddCartItemRequest,
  CartDto,
  CartItemDto,
  GuestCartItem,
  MergeCartRequest,
  UpdateCartItemRequest,
} from '../types/marketplace';

const GUEST_CART_STORAGE_KEY = '@paws_co/guest_cart_v1';

export const cartKeys = {
  all: ['cart'] as const,
  server: () => [...cartKeys.all, 'server'] as const,
  guest: () => [...cartKeys.all, 'guest'] as const,
};

function buildCartDtoFromGuest(items: GuestCartItem[]): CartDto {
  const cartItems: CartItemDto[] = items.map((item) => ({
    id: `${item.productId}::${item.variantId ?? 'default'}`,
    productId: item.productId,
    variantId: item.variantId ?? null,
    title: item.title,
    imageUrl: item.imageUrl ?? null,
    unitPricePaise: item.unitPricePaise,
    quantity: item.quantity,
    lineTotalPaise: item.unitPricePaise * item.quantity,
  }));
  const itemCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const subtotalPaise = cartItems.reduce((sum, i) => sum + i.lineTotalPaise, 0);
  return {
    items: cartItems,
    itemCount,
    subtotalPaise,
    shippingPaise: 0,
    totalPaise: subtotalPaise,
  };
}

export const guestCartStorage = {
  async getItems(): Promise<GuestCartItem[]> {
    try {
      const raw = await AsyncStorage.getItem(GUEST_CART_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) ? (parsed as GuestCartItem[]) : [];
    } catch {
      return [];
    }
  },

  async saveItems(items: GuestCartItem[]): Promise<void> {
    await AsyncStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(items));
  },

  async addItem(item: GuestCartItem): Promise<GuestCartItem[]> {
    const current = await guestCartStorage.getItems();
    const index = current.findIndex(
      (i) => i.productId === item.productId && (i.variantId ?? null) === (item.variantId ?? null),
    );
    const updated = [...current];
    if (index >= 0) {
      updated[index] = {
        ...updated[index],
        quantity: updated[index].quantity + item.quantity,
      };
    } else {
      updated.push(item);
    }
    await guestCartStorage.saveItems(updated);
    return updated;
  },

  async clear(): Promise<void> {
    await AsyncStorage.removeItem(GUEST_CART_STORAGE_KEY);
  },
};

export const cartApi = {
  async getCart(): Promise<CartDto> {
    const response = await ApiClient.get<CartDto>('/api/cart');
    return response.data;
  },

  async addItem(payload: AddCartItemRequest): Promise<CartDto> {
    const response = await ApiClient.post<CartDto>('/api/cart/items', payload);
    return response.data;
  },

  async updateItem(itemId: string, payload: UpdateCartItemRequest): Promise<CartDto> {
    const response = await ApiClient.put<CartDto>(`/api/cart/items/${itemId}`, payload);
    return response.data;
  },

  async removeItem(itemId: string): Promise<CartDto> {
    const response = await ApiClient.delete<CartDto>(`/api/cart/items/${itemId}`);
    return response.data;
  },

  async mergeCart(payload: MergeCartRequest): Promise<CartDto> {
    const response = await ApiClient.post<CartDto>('/api/cart/merge', payload);
    return response.data;
  },

  async mergeGuestCartIntoServer(): Promise<CartDto | null> {
    const guestItems = await guestCartStorage.getItems();
    if (guestItems.length === 0) return null;
    const merged = await cartApi.mergeCart({
      items: guestItems.map((item) => ({
        productId: item.productId,
        variantId: item.variantId ?? null,
        quantity: item.quantity,
      })),
    });
    await guestCartStorage.clear();
    return merged;
  },

  async applyCoupon(code: string): Promise<CartDto> {
    const response = await ApiClient.post<CartDto>('/api/cart/coupon', { code });
    return response.data;
  },

  async removeCoupon(): Promise<CartDto> {
    const response = await ApiClient.delete<CartDto>('/api/cart/coupon');
    return response.data;
  },
};

export function useUpdateCartItem(isAuthenticated: boolean) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ itemId, quantity }: { itemId: string; quantity: number }) => {
      if (isAuthenticated) {
        return cartApi.updateItem(itemId, { quantity });
      }
      const items = await guestCartStorage.getItems();
      const updated = items
        .map((item) =>
          `${item.productId}::${item.variantId ?? 'default'}` === itemId
            ? { ...item, quantity }
            : item,
        )
        .filter((item) => item.quantity > 0);
      await guestCartStorage.saveItems(updated);
      return buildCartDtoFromGuest(updated);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cartKeys.all });
    },
  });
}

export function useRemoveCartItem(isAuthenticated: boolean) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (itemId: string) => {
      if (isAuthenticated) {
        return cartApi.removeItem(itemId);
      }
      const items = await guestCartStorage.getItems();
      const updated = items.filter(
        (item) => `${item.productId}::${item.variantId ?? 'default'}` !== itemId,
      );
      await guestCartStorage.saveItems(updated);
      return buildCartDtoFromGuest(updated);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cartKeys.all });
    },
  });
}

export function useApplyCoupon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => cartApi.applyCoupon(code),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cartKeys.all });
    },
  });
}

export function useRemoveCoupon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => cartApi.removeCoupon(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cartKeys.all });
    },
  });
}

export function useCart(isAuthenticated: boolean) {
  return useQuery({
    queryKey: isAuthenticated ? cartKeys.server() : cartKeys.guest(),
    queryFn: async (): Promise<CartDto> => {
      if (isAuthenticated) {
        return cartApi.getCart();
      }
      const items = await guestCartStorage.getItems();
      return buildCartDtoFromGuest(items);
    },
  });
}

export function useAddToCart(isAuthenticated: boolean) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (item: GuestCartItem) => {
      if (isAuthenticated) {
        return cartApi.addItem({
          productId: item.productId,
          variantId: item.variantId ?? null,
          quantity: item.quantity,
        });
      }
      const updated = await guestCartStorage.addItem(item);
      return buildCartDtoFromGuest(updated);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cartKeys.all });
    },
  });
}
