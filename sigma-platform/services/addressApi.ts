import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ApiClient from "./ApiClient";
import type { AddressUpsertRequest, UserAddressDto } from "../types/marketplace";

export const addressKeys = {
  all: ["addresses"] as const,
};

export const addressApi = {
  async list(): Promise<UserAddressDto[]> {
    const { data } = await ApiClient.get<UserAddressDto[]>("Addresses");
    return Array.isArray(data) ? data : [];
  },

  async create(payload: AddressUpsertRequest): Promise<UserAddressDto> {
    const { data } = await ApiClient.post<UserAddressDto>("Addresses", payload);
    return data;
  },

  async update(id: number, payload: AddressUpsertRequest): Promise<UserAddressDto> {
    const { data } = await ApiClient.put<UserAddressDto>(`Addresses/${id}`, payload);
    return data;
  },

  async remove(id: number): Promise<void> {
    await ApiClient.delete(`Addresses/${id}`);
  },
};

export function useAddressesQuery(enabled: boolean) {
  return useQuery({
    queryKey: addressKeys.all,
    queryFn: () => addressApi.list(),
    enabled,
  });
}

export function useCreateAddressMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: AddressUpsertRequest) => addressApi.create(payload),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: addressKeys.all }),
  });
}

export function useUpdateAddressMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: AddressUpsertRequest }) =>
      addressApi.update(id, payload),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: addressKeys.all }),
  });
}

export function useDeleteAddressMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => addressApi.remove(id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: addressKeys.all }),
  });
}
