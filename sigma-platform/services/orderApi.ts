import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ApiClient from "./ApiClient";
import type {
  CheckoutRequest,
  CreateReturnRequest,
  OrderDto,
  PagedOrdersResult,
  ReturnRequestDto,
} from "../types/marketplace";

export const orderKeys = {
  list: (page: number, pageSize: number) => ["orders", "list", page, pageSize] as const,
  detail: (id: number) => ["orders", "detail", id] as const,
};

export const orderApi = {
  async listMyOrders(page = 1, pageSize = 20): Promise<PagedOrdersResult> {
    const { data } = await ApiClient.get<PagedOrdersResult>("Orders", {
      params: { page, pageSize },
    });
    return {
      items: Array.isArray(data?.items) ? data.items : [],
      totalCount: data?.totalCount ?? 0,
      page: data?.page ?? page,
      pageSize: data?.pageSize ?? pageSize,
    };
  },

  async getOrderById(id: number): Promise<OrderDto> {
    const { data } = await ApiClient.get<OrderDto>(`Orders/${id}`);
    return data;
  },

  async checkout(payload: CheckoutRequest, idempotencyKey: string): Promise<OrderDto> {
    const { data } = await ApiClient.post<OrderDto>("Orders/checkout", payload, {
      headers: { "Idempotency-Key": idempotencyKey },
    });
    return data;
  },

  async cancelOrder(id: number): Promise<string> {
    const { data } = await ApiClient.post<string>(`orders/${id}/cancel`, {});
    return data;
  },

  async requestReturn(subOrderId: number, payload: CreateReturnRequest): Promise<ReturnRequestDto> {
    const { data } = await ApiClient.post<ReturnRequestDto>(
      `suborders/${subOrderId}/returns`,
      payload
    );
    return data;
  },
};

export function useMyOrdersQuery(enabled: boolean, page = 1, pageSize = 20) {
  return useQuery({
    queryKey: orderKeys.list(page, pageSize),
    queryFn: () => orderApi.listMyOrders(page, pageSize),
    enabled,
  });
}

export function useOrderDetailQuery(id: number, enabled: boolean) {
  return useQuery({
    queryKey: orderKeys.detail(id),
    queryFn: () => orderApi.getOrderById(id),
    enabled: enabled && id > 0,
  });
}

export function useCheckoutMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ payload, idempotencyKey }: { payload: CheckoutRequest; idempotencyKey: string }) =>
      orderApi.checkout(payload, idempotencyKey),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
  });
}

export function useCancelOrderMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => orderApi.cancelOrder(id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["orders"] }),
  });
}

export function useRequestReturnMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ subOrderId, reason }: { subOrderId: number; reason: string }) =>
      orderApi.requestReturn(subOrderId, { reason }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["orders"] }),
  });
}
