import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import ApiClient from './ApiClient';
import type { CreatePetProfileRequest, PetProfileDto } from '../types/marketplace';

export const petProfileKeys = {
  all: ['pet-profiles'] as const,
  list: () => [...petProfileKeys.all, 'list'] as const,
};

export const petProfileApi = {
  async getPets(): Promise<PetProfileDto[]> {
    const response = await ApiClient.get<PetProfileDto[]>('/api/pets');
    return Array.isArray(response.data) ? response.data : [];
  },

  async createPet(payload: CreatePetProfileRequest): Promise<PetProfileDto> {
    const response = await ApiClient.post<PetProfileDto>('/api/pets', payload);
    return response.data;
  },

  async updatePet(id: string, payload: Partial<CreatePetProfileRequest>): Promise<PetProfileDto> {
    const response = await ApiClient.put<PetProfileDto>(`/api/pets/${id}`, payload);
    return response.data;
  },

  async deletePet(id: string): Promise<void> {
    await ApiClient.delete(`/api/pets/${id}`);
  },
};

export function usePetProfiles(enabled = true) {
  return useQuery({
    queryKey: petProfileKeys.list(),
    queryFn: () => petProfileApi.getPets(),
    enabled,
  });
}

export function useCreatePetProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreatePetProfileRequest) => petProfileApi.createPet(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: petProfileKeys.all });
    },
  });
}
