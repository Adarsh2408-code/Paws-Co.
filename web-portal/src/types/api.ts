export interface AuthTokenResponse {
  tokenType?: string;
  accessToken: string;
  expiresIn?: number;
  refreshToken?: string;
}

export interface PickupAddressDto {
  id: number;
  label: string;
  contactName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface SellerProfileDto {
  id: number;
  userId: string;
  storeName: string;
  slug: string;
  description?: string | null;
  kycStatus: string;
  kycRejectionReason?: string | null;
  isSuspended: boolean;
  isVerifiedBadge: boolean;
  panMasked?: string | null;
  gstinMasked?: string | null;
  averageRating: number;
  ratingCount: number;
  pickupAddresses: PickupAddressDto[];
}

export interface CategoryDto {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  returnWindowDays: number;
  isConsumable?: boolean;
  commissionRateBpsOverride?: number | null;
  sortOrder: number;
  isActive?: boolean;
  iconUrl?: string | null;
  children?: CategoryDto[];
}

export interface ReturnRequestDto {
  id: number;
  subOrderId: number;
  status: string;
  reason: string;
  refundAmountPaise: number;
}

export interface SettlementDto {
  id: number;
  sellerProfileId: number;
  grossSalesPaise: number;
  commissionPaise: number;
  feesPaise: number;
  refundsPaise: number;
  netPayoutPaise: number;
  status: string;
  payoutReference?: string | null;
  paidAt?: string | null;
}

export interface SellerProductSummaryDto {
  id: number;
  title: string;
  slug: string;
  status: "Draft" | "PendingReview" | "Active" | "Archived";
  minPricePaise: number;
  categoryId: number;
  brandId?: number | null;
  activeVariantCount: number;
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

export interface MediaUploadAcceptedResponse {
  mediaId: number;
  productId: number;
  processingStatus: "Pending" | "Processing" | "Ready" | "Failed";
  storageKey: string;
  mediaType: "Image" | "Video";
}

export interface MediaStatusResponse {
  mediaId: number;
  productId: number;
  mediaType: "Image" | "Video";
  processingStatus: "Pending" | "Processing" | "Ready" | "Failed";
  storageKey: string;
  originalUrl: string;
  thumbUrl?: string | null;
  cardUrl?: string | null;
  fullUrl?: string | null;
  videoUrl?: string | null;
  failureReason?: string | null;
}

export interface SubOrderDto {
  id: number;
  orderId: number;
  sellerProfileId: number;
  status: string;
  subtotalPaise: number;
  awb?: string | null;
  courierName?: string | null;
  shippedAt?: string | null;
  deliveredAt?: string | null;
}
