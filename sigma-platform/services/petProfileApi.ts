import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import ApiClient from "./ApiClient";
import type { PetProfileDto, UpsertPetProfileRequest } from "../types/marketplace";

export const petProfileKeys = {
  all: ["pet-profiles"] as const,
};

export const petProfileApi = {
  async listMyPets(): Promise<PetProfileDto[]> {
    const { data } = await ApiClient.get<PetProfileDto[]>("pet-profiles");
    return Array.isArray(data) ? data : [];
  },

  async createPet(payload: UpsertPetProfileRequest): Promise<PetProfileDto> {
    const { data } = await ApiClient.post<PetProfileDto>("pet-profiles", payload);
    return data;
  },

  async updatePet(id: number, payload: UpsertPetProfileRequest): Promise<PetProfileDto> {
    const { data } = await ApiClient.put<PetProfileDto>(`pet-profiles/${id}`, payload);
    return data;
  },

  async deletePet(id: number): Promise<void> {
    await ApiClient.delete(`pet-profiles/${id}`);
  },
};

export function useMyPetsQuery(enabled: boolean) {
  return useQuery({
    queryKey: petProfileKeys.all,
    queryFn: () => petProfileApi.listMyPets(),
    enabled,
  });
}

export function useCreatePetMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpsertPetProfileRequest) => petProfileApi.createPet(payload),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: petProfileKeys.all }),
  });
}

export function useUpdatePetMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpsertPetProfileRequest }) =>
      petProfileApi.updatePet(id, payload),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: petProfileKeys.all }),
  });
}

export function useDeletePetMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => petProfileApi.deletePet(id),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: petProfileKeys.all }),
  });
}
