import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import ApiClient from './ApiClient';
import type { AddressDto, CreateAddressRequest } from '../types/marketplace';

export const addressKeys = {
  all: ['addresses'] as const,
  list: () => [...addressKeys.all, 'list'] as const,
};

export const addressApi = {
  async getAddresses(): Promise<AddressDto[]> {
    const response = await ApiClient.get<AddressDto[]>('/api/addresses');
    return Array.isArray(response.data) ? response.data : [];
  },

  async createAddress(payload: CreateAddressRequest): Promise<AddressDto> {
    const response = await ApiClient.post<AddressDto>('/api/addresses', payload);
    return response.data;
  },

  async updateAddress(id: string, payload: Partial<CreateAddressRequest>): Promise<AddressDto> {
    const response = await ApiClient.put<AddressDto>(`/api/addresses/${id}`, payload);
    return response.data;
  },

  async deleteAddress(id: string): Promise<void> {
    await ApiClient.delete(`/api/addresses/${id}`);
  },
};

export function useAddresses(enabled = true) {
  return useQuery({
    queryKey: addressKeys.list(),
    queryFn: () => addressApi.getAddresses(),
    enabled,
  });
}

export function useCreateAddress() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateAddressRequest) => addressApi.createAddress(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: addressKeys.all });
    },
  });
}
