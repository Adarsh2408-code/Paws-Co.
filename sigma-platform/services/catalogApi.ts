import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import ApiClient from "./ApiClient";
import type {
  BrandDto,
  CatalogSearchParams,
  CatalogSearchResult,
  CategoryTreeDto,
  ProductDetailDto,
  ServiceabilityResult,
} from "../types/marketplace";

export const catalogKeys = {
  all: ["catalog"] as const,
  search: (params: CatalogSearchParams) => ["catalog", "search", params] as const,
  detail: (slug: string) => ["catalog", "product", slug] as const,
  categories: (species?: string) => ["catalog", "categories", species ?? "all"] as const,
  brands: ["catalog", "brands"] as const,
  pincode: (pincode: string) => ["shipping", "pincode", pincode] as const,
};

function cleanSearchParams(params: CatalogSearchParams): Record<string, string | number | boolean> {
  const query: Record<string, string | number | boolean> = {};
  if (params.q?.trim()) query.q = params.q.trim();
  if (params.species?.trim()) query.species = params.species.trim();
  if (params.categoryId) query.categoryId = params.categoryId;
  if (params.categorySlug?.trim()) query.categorySlug = params.categorySlug.trim();
  if (params.brandId) query.brandId = params.brandId;
  if (params.lifeStage?.trim()) query.lifeStage = params.lifeStage.trim();
  if (params.breedSize?.trim()) query.breedSize = params.breedSize.trim();
  if (params.dietaryTag?.trim()) query.dietaryTag = params.dietaryTag.trim();
  if (params.minPricePaise !== undefined) query.minPricePaise = params.minPricePaise;
  if (params.maxPricePaise !== undefined) query.maxPricePaise = params.maxPricePaise;
  if (params.minRating !== undefined) query.minRating = params.minRating;
  if (params.inStockOnly) query.inStockOnly = true;
  if (params.sort) query.sort = params.sort;
  query.page = params.page ?? 1;
  query.pageSize = params.pageSize ?? 20;
  return query;
}

export const catalogApi = {
  async searchProducts(params: CatalogSearchParams): Promise<CatalogSearchResult> {
    const { data } = await ApiClient.get<CatalogSearchResult>("products", {
      params: cleanSearchParams(params),
    });
    return {
      items: Array.isArray(data?.items) ? data.items : [],
      totalCount: data?.totalCount ?? 0,
      page: data?.page ?? params.page ?? 1,
      pageSize: data?.pageSize ?? params.pageSize ?? 20,
    };
  },

  async getProductBySlug(slug: string): Promise<ProductDetailDto> {
    const { data } = await ApiClient.get<ProductDetailDto>(`products/${encodeURIComponent(slug)}`);
    return data;
  },

  async getCategories(species?: string): Promise<CategoryTreeDto[]> {
    const params = species?.trim() ? { species: species.trim() } : undefined;
    const { data } = await ApiClient.get<CategoryTreeDto[]>("categories", { params });
    return Array.isArray(data) ? data : [];
  },

  async getBrands(): Promise<BrandDto[]> {
    const { data } = await ApiClient.get<BrandDto[]>("brands");
    return Array.isArray(data) ? data : [];
  },

  async checkPincode(pincode: string, weightGrams = 1000): Promise<ServiceabilityResult> {
    const { data } = await ApiClient.get<ServiceabilityResult>("shipping/check-pincode", {
      params: { pincode: pincode.trim(), weightGrams },
    });
    return data;
  },
};

export function useProductSearchQuery(params: CatalogSearchParams, enabled = true) {
  return useQuery({
    queryKey: catalogKeys.search(params),
    queryFn: () => catalogApi.searchProducts(params),
    enabled,
  });
}

export function useInfiniteProductSearchQuery(params: Omit<CatalogSearchParams, "page">) {
  return useInfiniteQuery({
    queryKey: ["catalog", "infinite-search", params] as const,
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      catalogApi.searchProducts({
        ...params,
        page: pageParam,
        pageSize: params.pageSize ?? 20,
      }),
    getNextPageParam: (lastPage) => {
      const loaded = lastPage.page * lastPage.pageSize;
      return loaded < lastPage.totalCount ? lastPage.page + 1 : undefined;
    },
  });
}

export function useProductDetailQuery(slug: string, enabled = true) {
  return useQuery({
    queryKey: catalogKeys.detail(slug),
    queryFn: () => catalogApi.getProductBySlug(slug),
    enabled: enabled && slug.trim().length > 0,
  });
}

export function useCategoriesQuery(species?: string) {
  return useQuery({
    queryKey: catalogKeys.categories(species),
    queryFn: () => catalogApi.getCategories(species),
  });
}

export function useBrandsQuery() {
  return useQuery({
    queryKey: catalogKeys.brands,
    queryFn: () => catalogApi.getBrands(),
  });
}

export function usePincodeCheckQuery(pincode: string, enabled = false) {
  return useQuery({
    queryKey: catalogKeys.pincode(pincode),
    queryFn: () => catalogApi.checkPincode(pincode),
    enabled: enabled && /^\d{6}$/.test(pincode.trim()),
  });
}
