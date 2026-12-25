export type PetSpecies = "Dog" | "Cat" | "Bird" | "Fish" | "SmallPet";

export type PetLifeStage = "PuppyKitten" | "Adult" | "Senior" | "AllStages";

export type PetBreedSize = "Toy" | "Small" | "Medium" | "Large" | "AllSizes";

export type PaymentMethod = "Prepaid" | "Cod";

export type CatalogSortOption =
  | "relevance"
  | "rating_desc"
  | "price_asc"
  | "price_desc"
  | "newest";

export const PET_SPECIES_OPTIONS: readonly PetSpecies[] = [
  "Dog",
  "Cat",
  "Bird",
  "Fish",
  "SmallPet",
] as const;

export const PET_LIFE_STAGE_OPTIONS: readonly PetLifeStage[] = [
  "PuppyKitten",
  "Adult",
  "Senior",
  "AllStages",
] as const;

export const PET_BREED_SIZE_OPTIONS: readonly PetBreedSize[] = [
  "Toy",
  "Small",
  "Medium",
  "Large",
  "AllSizes",
] as const;

export const SPECIES_DISPLAY_LABELS: Record<PetSpecies, string> = {
  Dog: "Dog",
  Cat: "Cat",
  Bird: "Bird",
  Fish: "Fish",
  SmallPet: "Small Pet",
};

export interface CategoryTreeDto {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  returnWindowDays: number;
  sortOrder: number;
  iconUrl?: string | null;
  children: CategoryTreeDto[];
}

export interface BrandDto {
  id: number;
  name: string;
  slug: string;
  logoUrl?: string | null;
  isVerified: boolean;
}

export interface CatalogSearchParams {
  q?: string;
  species?: string;
  categoryId?: number;
  categorySlug?: string;
  brandId?: number;
  lifeStage?: string;
  breedSize?: string;
  dietaryTag?: string;
  minPricePaise?: number;
  maxPricePaise?: number;
  minRating?: number;
  inStockOnly?: boolean;
  sort?: CatalogSortOption;
  page?: number;
  pageSize?: number;
}

export interface CatalogProductSummary {
  productId?: number;
  id?: number;
  title: string;
  slug: string;
  species: PetSpecies | string | number;
  minPricePaise: number;
  averageRating: number;
  reviewCount: number;
  inStock: boolean;
  stockQuantity?: number;
  thumbnailUrl?: string | null;
  isVerifiedSeller?: boolean;
}

export interface CatalogSearchResult {
  items: CatalogProductSummary[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface ProductCategoryDto {
  id: number;
  name: string;
  slug: string;
  returnWindowDays: number;
}

export interface ProductSellerSummaryDto {
  id: number;
  storeName: string;
  slug: string;
  isVerifiedBadge: boolean;
  averageRating: number;
}

export interface ProductVariantDto {
  id: number;
  sku: string;
  title: string;
  pricePaise: number;
  mrpPaise?: number | null;
  stockQuantity: number;
  weightGrams?: number | null;
  isActive: boolean;
}

export interface ProductMediaDto {
  id: number;
  url?: string;
  thumbUrl?: string | null;
  cardUrl?: string | null;
  fullUrl?: string | null;
  altText?: string | null;
  sortOrder: number;
}

export interface ProductDetailDto {
  id: number;
  title: string;
  slug: string;
  description?: string | null;
  species?: string | null;
  lifeStage?: string | null;
  breedSize?: string | null;
  dietaryTags?: string | null;
  minPricePaise: number;
  averageRating: number;
  ratingCount: number;
  category: ProductCategoryDto;
  brand?: BrandDto | null;
  seller: ProductSellerSummaryDto;
  variants: ProductVariantDto[];
  media: ProductMediaDto[];
}

export interface ServiceabilityResult {
  isServiceable: boolean;
  codAvailable: boolean;
  estimatedDeliveryDays: number;
  estimatedShippingPaise: number;
  courierName: string;
}

export type StockFlag = "Available" | "LowStock" | "OutOfStock";

export interface CartLineItemDto {
  variantId: number;
  productId: number;
  productTitle: string;
  variantLabel: string;
  sku: string;
  unitPricePaise: number;
  quantity: number;
  lineSubtotalPaise: number;
  lineTaxPaise: number;
  stockQuantity: number;
  stockFlag: StockFlag;
}

export interface CartSellerGroupDto {
  sellerProfileId: number;
  storeName: string;
  items: CartLineItemDto[];
}

export interface CartSummaryDto {
  groups: CartSellerGroupDto[];
  subtotalPaise: number;
  estimatedShippingPaise: number;
  estimatedTaxPaise: number;
  discountPaise: number;
  grandTotalPaise: number;
}

export interface GuestCartItem {
  variantId: number;
  quantity: number;
  productTitle?: string;
  variantLabel?: string;
  unitPricePaise?: number;
}

export interface MergeCartItemRequest {
  variantId: number;
  quantity: number;
}

export interface PetProfileDto {
  id: number;
  name: string;
  species: string;
  breed?: string | null;
  ageMonths?: number | null;
  weightGrams?: number | null;
  lifeStage?: string | null;
  dietaryTagsCsv?: string | null;
  notes?: string | null;
}

export interface UpsertPetProfileRequest {
  name: string;
  species: string;
  breed?: string | null;
  ageMonths?: number | null;
  weightGrams?: number | null;
  lifeStage?: string | null;
  notes?: string | null;
}

export interface WishlistItemDto {
  id: number;
  productId: number;
  title: string;
  slug: string;
  minPricePaise: number;
}

export interface WishlistToggleResult {
  productId: number;
  isWishlisted: boolean;
}

export interface UserAddressDto {
  id: number;
  userId: string;
  label: string;
  recipientName: string;
  phoneNumber: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface AddressUpsertRequest {
  label: string;
  recipientName: string;
  phoneNumber: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface OrderItemDto {
  id: number;
  subOrderId: number;
  productId: number;
  productVariantId: number;
  productTitleSnapshot: string;
  variantLabelSnapshot: string;
  skuSnapshot: string;
  unitPricePaise: number;
  quantity: number;
  gstRateBps: number;
  taxPaise: number;
  lineTotalPaise: number;
}

export interface SubOrderDto {
  id: number;
  subOrderNumber: string;
  orderId: number;
  sellerProfileId: number;
  status: string;
  subtotalPaise: number;
  shippingPaise: number;
  taxPaise: number;
  commissionPaise: number;
  totalPaise: number;
  trackingNumber?: string | null;
  courierName?: string | null;
  deliveredAt?: string | null;
  items?: OrderItemDto[];
}

export interface OrderDto {
  id: number;
  orderNumber: string;
  buyerUserId: string;
  paymentMethod: PaymentMethod | number;
  paymentStatus: string | number;
  subtotalPaise: number;
  discountPaise: number;
  shippingPaise: number;
  taxPaise: number;
  totalPaise: number;
  couponCode?: string | null;
  created?: string;
  subOrders: SubOrderDto[];
}

export interface PagedOrdersResult {
  items: OrderDto[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface CheckoutRequest {
  addressId: number;
  paymentMethod: 0 | 1; // 0 = Prepaid, 1 = Cod
  couponCode?: string | null;
}

export function normalizeSpeciesLabel(value: PetSpecies | string | number): string {
  if (typeof value === "number") {
    return PET_SPECIES_OPTIONS[value] ?? "Pet";
  }
  const key = value.trim();
  const matched = PET_SPECIES_OPTIONS.find((s) => s.toLowerCase() === key.toLowerCase());
  return matched ? SPECIES_DISPLAY_LABELS[matched] : key;
}

export function getCatalogItemId(item: CatalogProductSummary): number {
  return item.productId ?? item.id ?? 0;
}
