import ApiClient from "../../../services/ApiClient";
import type {
  ApplySellerProfileRequest,
  ProductStatus,
  QuickVariantUpdate,
  SellerProductSummary,
  SellerProfile,
  SellerSubOrder,
  ShipSubOrderRequest,
  SubOrderStatus,
} from "../types/seller.types";

export const sellerApi = {
  async getMyProfile(): Promise<SellerProfile | null> {
    try {
      const { data } = await ApiClient.get<SellerProfile>("seller/profile");
      return data;
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 404) return null;
      throw err;
    }
  },

  async applyKyc(payload: ApplySellerProfileRequest): Promise<SellerProfile> {
    const { data } = await ApiClient.post<SellerProfile>("seller/profile", payload);
    return data;
  },

  async listSubOrders(status?: SubOrderStatus | "ALL"): Promise<SellerSubOrder[]> {
    const params = status && status !== "ALL" ? { status } : undefined;
    const { data } = await ApiClient.get<SellerSubOrder[]>("seller/suborders", { params });
    return Array.isArray(data) ? data : [];
  },

  async confirmSubOrder(subOrderId: number): Promise<SellerSubOrder> {
    const { data } = await ApiClient.post<SellerSubOrder>(`seller/suborders/${subOrderId}/confirm`, {});
    return data;
  },

  async packSubOrder(subOrderId: number): Promise<SellerSubOrder> {
    const { data } = await ApiClient.post<SellerSubOrder>(`seller/suborders/${subOrderId}/pack`, {});
    return data;
  },

  async shipSubOrder(subOrderId: number, payload: ShipSubOrderRequest): Promise<SellerSubOrder> {
    const { data } = await ApiClient.post<SellerSubOrder>(`seller/suborders/${subOrderId}/ship`, payload);
    return data;
  },

  async listProducts(): Promise<SellerProductSummary[]> {
    const { data } = await ApiClient.get<SellerProductSummary[]>("seller/products");
    return Array.isArray(data) ? data : [];
  },

  async updateProductStatus(productId: number, status: ProductStatus): Promise<SellerProductSummary> {
    const { data } = await ApiClient.patch<SellerProductSummary>(
      `seller/products/${productId}/status`,
      { status }
    );
    return data;
  },

  async addQuickVariant(productId: number, payload: QuickVariantUpdate): Promise<void> {
    await ApiClient.post(`seller/products/${productId}/variants`, payload);
  },

  async updateQuickVariant(productId: number, variantId: number, payload: QuickVariantUpdate): Promise<void> {
    await ApiClient.put(`seller/products/${productId}/variants/${variantId}`, payload);
  },
};
