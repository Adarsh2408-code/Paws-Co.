import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import ApiClient from './ApiClient';
import { cartKeys } from './cartApi';
import type {
  CreateOrderRequest,
  CreateOrderResponseDto,
  OrderDetailDto,
  OrderSummaryDto,
  ReturnOrderRequest,
  VerifyPaymentRequest,
} from '../types/marketplace';

export const orderKeys = {
  all: ['orders'] as const,
  list: () => [...orderKeys.all, 'list'] as const,
  detail: (orderId: string) => [...orderKeys.all, 'detail', orderId] as const,
};

export const orderApi = {
  async getOrders(): Promise<OrderSummaryDto[]> {
    const response = await ApiClient.get<OrderSummaryDto[]>('/api/orders');
    return Array.isArray(response.data) ? response.data : [];
  },

  async getOrderById(orderId: string): Promise<OrderDetailDto> {
    const response = await ApiClient.get<OrderDetailDto>(`/api/orders/${orderId}`);
    return response.data;
  },

  async createOrder(
    payload: CreateOrderRequest,
    idempotencyKey: string,
  ): Promise<CreateOrderResponseDto> {
    const response = await ApiClient.post<CreateOrderResponseDto>('/api/orders', payload, {
      headers: {
        'Idempotency-Key': idempotencyKey,
      },
    });
    return response.data;
  },

  async verifyPayment(payload: VerifyPaymentRequest): Promise<OrderDetailDto> {
    const response = await ApiClient.post<OrderDetailDto>('/api/payments/verify', payload);
    return response.data;
  },

  async cancelOrder(orderId: string, reason?: string): Promise<OrderDetailDto> {
    const response = await ApiClient.post<OrderDetailDto>(`/api/orders/${orderId}/cancel`, {
      reason,
    });
    return response.data;
  },

  async requestReturn(orderId: string, payload: ReturnOrderRequest): Promise<OrderDetailDto> {
    const response = await ApiClient.post<OrderDetailDto>(
      `/api/orders/${orderId}/return`,
      payload,
    );
    return response.data;
  },
};

export function useOrders(enabled = true) {
  return useQuery({
    queryKey: orderKeys.list(),
    queryFn: () => orderApi.getOrders(),
    enabled,
  });
}

export function useOrderDetail(orderId: string, enabled = true) {
  return useQuery({
    queryKey: orderKeys.detail(orderId),
    queryFn: () => orderApi.getOrderById(orderId),
    enabled: enabled && Boolean(orderId),
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      payload,
      idempotencyKey,
    }: {
      payload: CreateOrderRequest;
      idempotencyKey: string;
    }) => orderApi.createOrder(payload, idempotencyKey),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.all });
      queryClient.invalidateQueries({ queryKey: cartKeys.all });
    },
  });
}

export function useVerifyPayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: VerifyPaymentRequest) => orderApi.verifyPayment(payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: orderKeys.detail(variables.orderId) });
      queryClient.invalidateQueries({ queryKey: orderKeys.list() });
    },
  });
}

export function useCancelOrder(orderId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reason?: string) => orderApi.cancelOrder(orderId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.detail(orderId) });
      queryClient.invalidateQueries({ queryKey: orderKeys.list() });
    },
  });
}

export function useRequestReturn(orderId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ReturnOrderRequest) => orderApi.requestReturn(orderId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orderKeys.detail(orderId) });
      queryClient.invalidateQueries({ queryKey: orderKeys.list() });
    },
  });
}
