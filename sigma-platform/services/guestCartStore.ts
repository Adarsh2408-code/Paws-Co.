import AsyncStorage from "@react-native-async-storage/async-storage";
import type { GuestCartItem } from "../types/marketplace";

const GUEST_CART_STORAGE_KEY = "pawsco_guest_cart_v1";

function isValidGuestItem(value: unknown): value is GuestCartItem {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.variantId === "number" &&
    Number.isFinite(record.variantId) &&
    typeof record.quantity === "number" &&
    record.quantity > 0
  );
}

export const guestCartStore = {
  async getItems(): Promise<GuestCartItem[]> {
    try {
      const raw = await AsyncStorage.getItem(GUEST_CART_STORAGE_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(isValidGuestItem);
    } catch {
      return [];
    }
  },

  async saveItems(items: GuestCartItem[]): Promise<void> {
    await AsyncStorage.setItem(GUEST_CART_STORAGE_KEY, JSON.stringify(items));
  },

  async addItem(item: GuestCartItem): Promise<GuestCartItem[]> {
    const current = await guestCartStore.getItems();
    const existingIndex = current.findIndex((x) => x.variantId === item.variantId);
    const next = [...current];
    if (existingIndex >= 0) {
      next[existingIndex] = {
        ...next[existingIndex],
        quantity: next[existingIndex].quantity + item.quantity,
      };
    } else {
      next.push(item);
    }
    await guestCartStore.saveItems(next);
    return next;
  },

  async updateQuantity(variantId: number, quantity: number): Promise<GuestCartItem[]> {
    const current = await guestCartStore.getItems();
    const next =
      quantity <= 0
        ? current.filter((x) => x.variantId !== variantId)
        : current.map((x) => (x.variantId === variantId ? { ...x, quantity } : x));
    await guestCartStore.saveItems(next);
    return next;
  },

  async removeItem(variantId: number): Promise<GuestCartItem[]> {
    return guestCartStore.updateQuantity(variantId, 0);
  },

  async clear(): Promise<void> {
    await AsyncStorage.removeItem(GUEST_CART_STORAGE_KEY);
  },

  async getTotalCount(): Promise<number> {
    const items = await guestCartStore.getItems();
    return items.reduce((sum, item) => sum + item.quantity, 0);
  },
};
