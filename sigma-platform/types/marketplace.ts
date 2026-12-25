export type Species = 'Dog' | 'Cat' | 'Bird' | 'Fish' | 'SmallPet';

export type LifeStage = 'Puppy' | 'Kitten' | 'Adult' | 'Senior' | 'AllStages';

export type BreedSize = 'Small' | 'Medium' | 'Large' | 'Giant' | 'AllSizes';

export type StockStatus = 'InStock' | 'LowStock' | 'OutOfStock';

export type ProductSortOption =
  | 'relevance'
  | 'price_asc'
  | 'price_desc'
  | 'rating_desc'
  | 'newest';

export interface CategoryDto {
  id: string;
  name: string;
  slug: string;
  species: Species;
  imageUrl?: string | null;
  productCount: number;
  children?: CategoryDto[];
}

export interface ProductSummaryDto {
  id: string;
  sku?: string;
  title: string;
  brand: string;
  species: Species;
  categoryId: string;
  categoryName?: string;
  lifeStage?: LifeStage;
  breedSize?: BreedSize;
  pricePaise: number;
  mrpPaise?: number | null;
  rating: number;
  reviewCount: number;
  imageUrl?: string | null;
  stockQuantity: number;
  stockStatus: StockStatus;
  sellerId: string;
  sellerName?: string;
  isVerifiedSeller: boolean;
  isFeatured?: boolean;
  isNewArrival?: boolean;
}

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
}

export interface ProductSearchParams {
  query?: string;
  species?: Species;
  categoryId?: string;
  brand?: string;
  lifeStage?: LifeStage;
  breedSize?: BreedSize;
  minPricePaise?: number;
  maxPricePaise?: number;
  minRating?: number;
  inStockOnly?: boolean;
  sortBy?: ProductSortOption;
  page?: number;
  pageSize?: number;
}

export interface PincodeCheckResponseDto {
  pincode: string;
  serviceable: boolean;
  city?: string | null;
  state?: string | null;
  estimatedDaysMin?: number | null;
  estimatedDaysMax?: number | null;
  codAvailable?: boolean;
  message: string;
}

export interface CartItemDto {
  id: string;
  productId: string;
  variantId?: string | null;
  title: string;
  imageUrl?: string | null;
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
  sellerName?: string;
  isVerifiedSeller?: boolean;
  stockStatus?: StockStatus;
}

export interface CartDto {
  items: CartItemDto[];
  itemCount: number;
  subtotalPaise: number;
  shippingPaise: number;
  totalPaise: number;
}

export interface GuestCartItem {
  productId: string;
  variantId?: string | null;
  title: string;
  imageUrl?: string | null;
  unitPricePaise: number;
  quantity: number;
}

export interface AddCartItemRequest {
  productId: string;
  variantId?: string | null;
  quantity: number;
}

export interface UpdateCartItemRequest {
  quantity: number;
}

export interface MergeCartRequest {
  items: Array<{
    productId: string;
    variantId?: string | null;
    quantity: number;
  }>;
}

export interface PetProfileDto {
  id: string;
  name: string;
  species: Species;
  breed?: string | null;
  lifeStage?: LifeStage;
  breedSize?: BreedSize;
  birthDate?: string | null;
  weightKg?: number | null;
  avatarUrl?: string | null;
  dietaryTags?: string[];
  isDefault?: boolean;
}

export interface CreatePetProfileRequest {
  name: string;
  species: Species;
  breed?: string | null;
  lifeStage?: LifeStage;
  breedSize?: BreedSize;
  birthDate?: string | null;
  weightKg?: number | null;
  dietaryTags?: string[];
  isDefault?: boolean;
}

export interface WishlistItemDto {
  id: string;
  productId: string;
  product: ProductSummaryDto;
  addedAt: string;
}

export interface AddressDto {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface CreateAddressRequest {
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Packed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled'
  | 'Returned';

export interface OrderItemDto {
  id: string;
  productId: string;
  title: string;
  imageUrl?: string | null;
  quantity: number;
  unitPricePaise: number;
  lineTotalPaise: number;
}

export interface OrderSummaryDto {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  itemCount: number;
  totalPaise: number;
  createdAt: string;
  estimatedDeliveryDate?: string | null;
}

export interface OrderDetailDto extends OrderSummaryDto {
  items: OrderItemDto[];
  subtotalPaise: number;
  shippingPaise: number;
  discountPaise: number;
  gstPaise?: number;
  shippingAddress: AddressDto;
  paymentMethod?: PaymentMethod;
  courierName?: string | null;
  awbNumber?: string | null;
  canCancel?: boolean;
  canReturn?: boolean;
  returnWindowDays?: number | null;
  suborders?: SuborderSummaryDto[];
  timeline?: OrderTimelineStepDto[];
}

export interface ProductMediaDto {
  id: string;
  url: string;
  cardUrl?: string | null;
  mediaType: 'image' | 'video';
  thumbnailUrl?: string | null;
}

export interface ProductVariantDto {
  id: string;
  label: string;
  sku: string;
  pricePaise: number;
  mrpPaise?: number | null;
  stockQuantity: number;
  stockStatus: StockStatus;
}

export interface ProductDetailDto extends ProductSummaryDto {
  description: string;
  media: ProductMediaDto[];
  variants: ProductVariantDto[];
  returnPolicy: string;
  returnWindowDays: number;
  isConsumable: boolean;
  consumableDisclaimer?: string | null;
  canReview?: boolean;
}

export interface ProductReviewDto {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  title?: string | null;
  comment: string;
  isVerifiedBuyer: boolean;
  createdAt: string;
}

export interface CreateReviewRequest {
  rating: number;
  title?: string;
  comment: string;
}

export interface CartDtoExtended extends CartDto {
  couponCode?: string | null;
  discountPaise?: number;
  gstPaise?: number;
}

export type PaymentMethod = 'UPI' | 'CARD' | 'NETBANKING' | 'COD';

export const COD_MAX_CAP_PAISE = 300000;

export interface CreateOrderRequest {
  addressId: string;
  paymentMethod: PaymentMethod;
  couponCode?: string | null;
}

export interface SuborderSummaryDto {
  id: string;
  sellerId: string;
  sellerName: string;
  status: OrderStatus;
  itemCount: number;
  subtotalPaise: number;
  courierName?: string | null;
  awbNumber?: string | null;
}

export interface OrderTimelineStepDto {
  status: OrderStatus;
  label: string;
  timestamp?: string | null;
  completed: boolean;
}

export interface CreateOrderResponseDto {
  orderId: string;
  orderNumber: string;
  status: OrderStatus;
  totalPaise: number;
  paymentMethod: PaymentMethod;
  razorpayOrderId?: string | null;
  razorpayKeyId?: string | null;
  mockPaymentSupported?: boolean;
  suborders: SuborderSummaryDto[];
}

export interface VerifyPaymentRequest {
  orderId: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  mockSuccess?: boolean;
}

export interface ReturnOrderRequest {
  reason: string;
  notes?: string;
}
