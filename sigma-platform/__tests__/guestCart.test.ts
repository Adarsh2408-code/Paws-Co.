const memoryStorage = new Map<string, string>();

jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (key: string) => memoryStorage.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      memoryStorage.set(key, value);
    }),
    removeItem: jest.fn(async (key: string) => {
      memoryStorage.delete(key);
    }),
  },
}));

const mockPost = jest.fn();
jest.mock("../services/ApiClient", () => ({
  __esModule: true,
  default: {
    post: (...args: unknown[]) => mockPost(...args),
    get: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  },
}));

import { cartApi } from "../services/cartApi";
import { guestCartStore } from "../services/guestCartStore";

describe("guestCartStore & cartApi.mergeGuestCartOnLogin", () => {
  beforeEach(() => {
    memoryStorage.clear();
    jest.clearAllMocks();
  });

  it("accumulates duplicate variants, removes items when quantity <= 0, and computes total count", async () => {
    await guestCartStore.addItem({ variantId: 10, quantity: 2, productTitle: "Kibble", unitPricePaise: 50000 });
    await guestCartStore.addItem({ variantId: 10, quantity: 3, productTitle: "Kibble", unitPricePaise: 50000 });
    await guestCartStore.addItem({ variantId: 20, quantity: 1, productTitle: "Toy", unitPricePaise: 25000 });

    expect(await guestCartStore.getTotalCount()).toBe(6);

    // Updating quantity to 0 removes the line item cleanly (quantity clamping)
    await guestCartStore.updateQuantity(20, 0);
    expect(await guestCartStore.getItems()).toEqual([
      { variantId: 10, quantity: 5, productTitle: "Kibble", unitPricePaise: 50000 },
    ]);

    await guestCartStore.updateQuantity(10, -2);
    expect(await guestCartStore.getItems()).toEqual([]);
  });

  it("merges stored guest cart items via POST /api/cart/merge and clears AsyncStorage", async () => {
    mockPost.mockResolvedValue({ data: {} });
    await guestCartStore.addItem({ variantId: 1, quantity: 2, productTitle: "Salmon Treats" });
    await guestCartStore.addItem({ variantId: 2, quantity: 1, productTitle: "Leash" });

    const mergedCount = await cartApi.mergeGuestCartOnLogin();

    expect(mergedCount).toBe(2);
    expect(mockPost).toHaveBeenCalledTimes(1);
    expect(mockPost).toHaveBeenCalledWith("cart/merge", [
      { variantId: 1, quantity: 2 },
      { variantId: 2, quantity: 1 },
    ]);
    expect(await guestCartStore.getItems()).toEqual([]);
  });

  it("skips POST /api/cart/merge when guest cart is empty", async () => {
    const mergedCount = await cartApi.mergeGuestCartOnLogin();
    expect(mergedCount).toBe(0);
    expect(mockPost).not.toHaveBeenCalled();
  });

  it("filters corrupted or non-positive entries from storage", async () => {
    memoryStorage.set(
      "pawsco_guest_cart_v1",
      JSON.stringify([
        { variantId: 5, quantity: 2 },
        { variantId: 6, quantity: 0 },
        { variantId: 7, quantity: -1 },
        { bad: true },
      ])
    );
    expect(await guestCartStore.getItems()).toEqual([{ variantId: 5, quantity: 2 }]);
  });
});
