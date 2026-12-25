export type KycStatus =
  | "Draft"
  | "Submitted"
  | "UnderReview"
  | "Approved"
  | "Rejected"
  | "Suspended";

export type SubOrderStatus =
  | "PendingPayment"
  | "PendingConfirmation"
  | "Confirmed"
  | "Packed"
  | "Shipped"
  | "Delivered"
  | "Cancelled"
  | "ReturnRequested"
  | "Returned"
  | "Refunded";

export type ProductStatus = "Draft" | "PendingReview" | "Active" | "Archived";

export interface PickupAddress {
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

export interface SellerProfile {
  id: number;
  userId: string;
  storeName: string;
  slug: string;
  description?: string | null;
  kycStatus: KycStatus;
  kycRejectionReason?: string | null;
  isSuspended: boolean;
  isVerifiedBadge: boolean;
  panMasked?: string | null;
  gstinMasked?: string | null;
  averageRating: number;
  ratingCount: number;
  pickupAddresses: PickupAddress[];
}

export interface ApplySellerProfileRequest {
  storeName: string;
  pan: string;
  gstin?: string;
  description?: string;
  contactName?: string;
  phone?: string;
  email?: string;
  addressLabel?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface SellerSubOrder {
  id: number;
  orderId: number;
  sellerProfileId: number;
  status: SubOrderStatus;
  subtotalPaise: number;
  awb?: string | null;
  courierName?: string | null;
  shippedAt?: string | null;
  deliveredAt?: string | null;
}

export interface ShipSubOrderRequest {
  awb?: string;
  courierName?: string;
}

export interface SellerProductSummary {
  id: number;
  title: string;
  slug: string;
  status: ProductStatus;
  minPricePaise: number;
  categoryId: number;
  brandId?: number | null;
  activeVariantCount: number;
}

export interface QuickVariantUpdate {
  sku: string;
  title: string;
  pricePaise: number;
  mrpPaise?: number | null;
  stockQuantity: number;
  weightGrams?: number | null;
  isActive?: boolean;
}
