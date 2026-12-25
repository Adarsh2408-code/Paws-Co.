import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import ApiClient from './ApiClient';
import type {
  CategoryDto,
  CreateReviewRequest,
  PaginatedResult,
  PincodeCheckResponseDto,
  ProductDetailDto,
  ProductReviewDto,
  ProductSearchParams,
  ProductSummaryDto,
  Species,
} from '../types/marketplace';

export const catalogKeys = {
  all: ['catalog'] as const,
  categories: (species?: Species) => [...catalogKeys.all, 'categories', species ?? 'all'] as const,
  topRated: (species?: Species) => [...catalogKeys.all, 'top-rated', species ?? 'all'] as const,
  newArrivals: (species?: Species) => [...catalogKeys.all, 'new-arrivals', species ?? 'all'] as const,
  featured: (species?: Species) => [...catalogKeys.all, 'featured', species ?? 'all'] as const,
  search: (params: ProductSearchParams) => [...catalogKeys.all, 'search', params] as const,
  detail: (productId: string) => [...catalogKeys.all, 'detail', productId] as const,
  reviews: (productId: string) => [...catalogKeys.all, 'reviews', productId] as const,
  pincode: (pincode: string) => ['shipping', 'pincode', pincode] as const,
};

function cleanParams(params: Record<string, unknown>): Record<string, string | number | boolean> {
  const cleaned: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      cleaned[key] = value as string | number | boolean;
    }
  }
  return cleaned;
}

export const catalogApi = {
  async getCategories(species?: Species): Promise<CategoryDto[]> {
    const response = await ApiClient.get<CategoryDto[]>('/api/categories', {
      params: species ? { species } : undefined,
    });
    return Array.isArray(response.data) ? response.data : [];
  },

  async searchProducts(params: ProductSearchParams): Promise<PaginatedResult<ProductSummaryDto>> {
    const response = await ApiClient.get<PaginatedResult<ProductSummaryDto>>('/api/products', {
      params: cleanParams(params as Record<string, unknown>),
    });
    return response.data;
  },

  async getTopRated(species?: Species, pageSize = 10): Promise<ProductSummaryDto[]> {
    const result = await catalogApi.searchProducts({
      species,
      sortBy: 'rating_desc',
      page: 1,
      pageSize,
    });
    return result?.items ?? [];
  },

  async getNewArrivals(species?: Species, pageSize = 10): Promise<ProductSummaryDto[]> {
    const result = await catalogApi.searchProducts({
      species,
      sortBy: 'newest',
      page: 1,
      pageSize,
    });
    return result?.items ?? [];
  },

  async getFeatured(species?: Species, pageSize = 10): Promise<ProductSummaryDto[]> {
    const response = await ApiClient.get<ProductSummaryDto[] | PaginatedResult<ProductSummaryDto>>(
      '/api/products/featured',
      { params: cleanParams({ species, pageSize }) },
    );
    if (Array.isArray(response.data)) {
      return response.data;
    }
    return response.data?.items ?? [];
  },

  async checkPincode(pincode: string): Promise<PincodeCheckResponseDto> {
    const response = await ApiClient.get<PincodeCheckResponseDto>('/api/shipping/check-pincode', {
      params: { pincode },
    });
    return response.data;
  },

  async getProductDetail(productId: string): Promise<ProductDetailDto> {
    const response = await ApiClient.get<ProductDetailDto>(`/api/products/${productId}`);
    return response.data;
  },

  async getProductReviews(productId: string): Promise<ProductReviewDto[]> {
    const response = await ApiClient.get<ProductReviewDto[]>(`/api/products/${productId}/reviews`);
    return Array.isArray(response.data) ? response.data : [];
  },

  async createProductReview(
    productId: string,
    payload: CreateReviewRequest,
  ): Promise<ProductReviewDto> {
    const response = await ApiClient.post<ProductReviewDto>(
      `/api/products/${productId}/reviews`,
      payload,
    );
    return response.data;
  },
};

export function useProductDetail(productId: string) {
  return useQuery({
    queryKey: catalogKeys.detail(productId),
    queryFn: () => catalogApi.getProductDetail(productId),
    enabled: Boolean(productId),
  });
}

export function useProductReviews(productId: string) {
  return useQuery({
    queryKey: catalogKeys.reviews(productId),
    queryFn: () => catalogApi.getProductReviews(productId),
    enabled: Boolean(productId),
  });
}

export function useCreateProductReview(productId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateReviewRequest) =>
      catalogApi.createProductReview(productId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: catalogKeys.reviews(productId) });
      queryClient.invalidateQueries({ queryKey: catalogKeys.detail(productId) });
    },
  });
}

export function useCategories(species?: Species) {
  return useQuery({
    queryKey: catalogKeys.categories(species),
    queryFn: () => catalogApi.getCategories(species),
    staleTime: 5 * 60 * 1000,
  });
}

export function useTopRatedProducts(species?: Species) {
  return useQuery({
    queryKey: catalogKeys.topRated(species),
    queryFn: () => catalogApi.getTopRated(species),
  });
}

export function useNewArrivals(species?: Species) {
  return useQuery({
    queryKey: catalogKeys.newArrivals(species),
    queryFn: () => catalogApi.getNewArrivals(species),
  });
}

export function useFeaturedProducts(species?: Species) {
  return useQuery({
    queryKey: catalogKeys.featured(species),
    queryFn: () => catalogApi.getFeatured(species),
  });
}

export function useInfiniteProducts(params: Omit<ProductSearchParams, 'page'>) {
  const pageSize = params.pageSize ?? 20;
  return useInfiniteQuery({
    queryKey: catalogKeys.search({ ...params, pageSize }),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      catalogApi.searchProducts({
        ...params,
        page: pageParam,
        pageSize,
      }),
    getNextPageParam: (lastPage) =>
      lastPage && lastPage.hasNextPage ? lastPage.page + 1 : undefined,
  });
}

export function usePincodeCheck(pincode: string, enabled: boolean) {
  return useQuery({
    queryKey: catalogKeys.pincode(pincode),
    queryFn: () => catalogApi.checkPincode(pincode),
    enabled: enabled && /^\d{6}$/.test(pincode),
    retry: false,
  });
}
