# SIGMA → SIGMA Market: Complete Architecture Transformation Specification

> **Purpose:** Exhaustive inventory of **every major and minor change** required to transform the current SIGMA codebase into the vertical marketplace (**SIGMA Market**) defined in [MARKETPLACE_IDEA_MASTER.md](MARKETPLACE_IDEA_MASTER.md), measured against the audited baseline in [SIGMA_ARCHITECTURE_AND_SYSTEM_MANUAL.md](SIGMA_ARCHITECTURE_AND_SYSTEM_MANUAL.md) and actual source files under `D:\sigma-main`.
> **Core Rule:** New marketplace capabilities are **additive modules**; legacy social/LMS/chat features are **disabled via feature flags** (kept intact in code and migrations), while genuinely dead, broken, or insecure code is **deleted or hardened**.

---

## 1. Summary of the Gap

Auditing `D:\sigma-main\src` revealed three critical facts beyond the system manual:
1. **Zero commerce core exists today:** Despite Section 12 of the system manual claiming a catalog data model exists (`12/80` partial), `IApplicationDbContext` has **34 `DbSet`s** (33 documented + `UserGroupMembership`) and **zero** `Product`, `Variant`, `Category`, `Cart`, `Order`, `Payment`, `Shipment`, `Return`, `Review`, or `Ledger` entities.
2. **PostgreSQL is not wired up in backend code:** `appsettings.PostgreSQL.json` and `AppHost` `#if (UsePostgreSQL)` blocks exist, but `Panacee.Sigma.Infrastructure.csproj` only references SQL Server and SQLite, and `Infrastructure/DependencyInjection.cs` falls back to SQLite for anything other than SQL Server.
3. **Several production security & pipeline gaps exist in current code:** Unauthenticated media/S3/chat endpoints, an unrestricted role-switching testing endpoint, a `PostConfigure` rule weakening production passwords, wide-open CORS, and `pythonWorker` hardcoding 9:16 vertical Reel crops for all images.

---

## 2. Disposition Matrix: Delete vs. Flag Off vs. Do Not Reuse

### 2.1 What Must Be Deleted / Removed (Hard Cleanup)

| Target | Location | Why Delete / Remove |
| :--- | :--- | :--- |
| **Duplicate orphan `src/Application/` folder** | `src/Application/` (18 files under `Comments/`, `Posts/`, `StoriesTables/`) | Dead template-generated duplicate outside `Panacee.Sigma.Application`; causes confusion and never runs. |
| **Commented-out `Users.cs` endpoint file** | `src/Panacee.Sigma.Web/Endpoints/Users.cs` | 30 lines of dead commented code. |
| **Unrestricted self-role test endpoint** | `PUT /api/Identity/self-role` (`UpdateCurrentUserRoleForTesting`) in `src/Panacee.Sigma.Web/Endpoints/Identity.cs` | Security risk: lets any authenticated user switch roles (`SigmaGeneral`/`SigmaGold`/`SigmaEnterprise`) in production. Delete or guard strictly with `#if DEBUG` + `app.Environment.IsDevelopment()`. |
| **Unprotected `TestEndpoints`** | `src/Panacee.Sigma.Web/Endpoints/TestEndpoints.cs` | Remove from production builds or restrict to Development/Health checks. |
| **Unconditional password weakening** | `PostConfigure<IdentityOptions>` in `src/Panacee.Sigma.Infrastructure/DependencyInjection.cs` (L63–71) | Overrides `Program.cs`'s production password rules back to length 6 with no digit/uppercase/symbol checks. |
| **Hardcoded `AllowAnyOrigin()` CORS override** | `src/Panacee.Sigma.Web/DependencyInjection.cs` (L23–35) | Replace with environment-aware `AllowedOrigins` configuration in non-dev environments. |
| **SSL bypass on `EjabberdService`** | `DangerousAcceptAnyServerCertificateValidator` in `src/Panacee.Sigma.Infrastructure/DependencyInjection.cs` (L149–153) | Dangerous TLS bypass; remove (or restrict to explicit dev flag if Ejabberd is ever used locally). |
| **Suppressed EF migration warning** | `RelationalEventId.PendingModelChangesWarning` ignore in `Infrastructure/DependencyInjection.cs` (L52) | Hides schema/migration drift; remove so CI catches missing migrations. |
| **Unstripped `dotnet new` `#if` template directives** | `Program.cs`, `AppHost/Program.cs`, `Infrastructure/DependencyInjection.cs`, `Directory.Packages.props` (`UseAspire`, `UsePostgreSQL`, `UseSqlServer`, `UseApiOnly`) | Inactive preprocessor blocks compile out Aspire ServiceDefaults and PostgreSQL support. Clean up to match the chosen production stack. |
| **`registerEjabberd` call in onboarding & paywall gate** | `sigma-platform/services/RestAuthService.tsx` (auth flow) & `BusinessPaywallScreen` in `AuthStack.tsx` | Marketplace onboarding must not provision XMPP accounts or show SaaS paywalls. |

### 2.2 What Must Be Hidden / Disabled via Feature Flags (Keep Code & DB Migrations)

| Module / Component | Backend Scope | Mobile Scope (`sigma-platform`) |
| :--- | :--- | :--- |
| **Social Feed, Posts, Drafts, Scheduler** | Flag off `/api/Posts/*`, `/api/Hashtags/*`, `/api/SavedPostCollections/*`, `/api/LinkPreviews/*`; skip `ScheduledPostsPublisher` background polling when `SocialFeedEnabled = false`. | Hide `FeedStack` social timeline, `create` post composer, `engagement` (likes/reposts/comments), `ShareSheet`. |
| **Ephemeral Stories** | Flag off `/api/StoriesTables/*`. | Hide story trays and `StoryViewerScreen`. |
| **Short-Form Reels** | Flag off reel queries (`PostType.Shorts`). | Remove/hide `Reels` tab in `MainTabs.tsx` and `ReelsScreen`. |
| **Social Graph & Professional Networking** | Flag off `/api/Follows/*`, `/api/Connections/*`, `/api/Social/*`, `/api/ProfileViews/*`. | Hide `features/social`, `DiscoverStack` creator search, and follower/connection UI. |
| **LMS / Courses** | Flag off `/api/Courses/*`. | Remove/hide `Learning` tab in `MainTabs.tsx` and `features/learning`. |
| **Ejabberd XMPP & Group Chat** | Flag off `/api/Chat/*` and skip `EjabberdService` calls. | Bypass `EjabberdChatService`, `useGroupMembershipSync` in `AuthContext.tsx` (L38), `WatermelonDB` (`db/`) initialization, `InboxScreen`, `ChatScreen`, `GroupChatScreen`. |
| **SaaS Tier Role Switching (`SigmaGeneral/Gold/Enterprise`)** | Keep existing roles in DB for backward compatibility; stop assigning tier roles to marketplace buyers/sellers. | Disable `accountTier` preview/paywall UX (`AuthContext.tsx`). |

### 2.3 What Must NOT Be Reused for Marketplace

| Existing Component | Why Do NOT Reuse | Replacement |
| :--- | :--- | :--- |
| `Post` / `PostType.Product` (`6`) / `PostType.Service` (`7`) | Lacks variants, SKUs, MRP/selling price in paise, GST/HSN, stock, category attributes, moderation status. | New `Product`, `ProductVariant`, `ProductImage`, `InventoryItem` aggregates. |
| `Course.Price` (`decimal`) | Uses `decimal` without currency/paise precision, tax breakdown, or ledger entries. | Integer paise (`long`) + `LedgerAccount`/`LedgerEntry`. |
| `Comment` / `CommentLike` | Threaded post comments lack star ratings, verified-purchase checks, seller replies, and review moderation. | New `Review`, `ReviewMedia`, `SellerRating` entities. |
| `Ejabberd` XMPP + `IChatService` (in-memory) | Heavy infra to operate for v1; in-memory service loses messages on restart. | Simple DB-backed `OrderMessage` (order-scoped buyer–seller–support messaging). |

---

## 3. Backend Changes (.NET 10 Clean Architecture)

### 3.1 Domain Layer (`Panacee.Sigma.Domain`)

#### Minor Modifications to Existing Files
* **`Constants/Roles.cs`:** Add `Buyer` (or keep `User`), `Seller`, `Moderator`, `SupportAgent` alongside `Administrator` and legacy `Sigma*` constants.
* **`Constants/Policies.cs`:** Add marketplace policies (`CanApproveSellers`, `CanModerateProducts`, `CanManageOrders`, `CanProcessRefunds`, `CanRunSettlements`, `CanManageSectorConfig`).
* **`Enums/AccountType.cs`:** Add `Seller = 4` (alongside `User = 1`, `Creator = 2`, `Business = 3`).
* **`Enums/ReportTargetType.cs`:** Add `Product = 7`, `Seller = 8`, `Order = 9`, `Review = 10`.
* **Value Objects (New):** Add `Money` (integer paise `long`, currency `INR`) or standardize `long AmountPaise` + `Pincode` validation helpers.

#### Major Additions — New Entities & Enums (10 Functional Areas)
All entities inherit `BaseAuditableEntity` (or `BaseEntity` where immutable log) and store UTC timestamps and money in **integer paise (`long`)**:

1. **Sector & Catalog Configuration**
   * `Sector` (`Id`, `Code` e.g. `pet-care`, `DisplayNameJson` en/hi, `Currency`, `DefaultReturnWindowDays`, `CodEnabled`, `CodMaxOrderValuePaise`, `ProhibitedTermsJson`, `SellerSlaAcceptHours`, `SellerSlaDispatchHours`, `IsActive`)
   * `Category` (`SectorId`, `ParentId`, `Slug`, `NameJson` en/hi, `ReturnWindowDays`, `CommissionBps`, `SortOrder`, `IsActive`)
   * `AttributeDefinition` (`CategoryId`, `Key`, `LabelJson`, `DataType` select/multiselect/number/date/text/brand, `IsRequired`, `IsFilterable`, `OptionsJson`)
   * `Brand` (`SectorId`, `Name`, `Slug`, `LogoUrl`, `IsVerified`)
2. **Sellers & KYC**
   * `SellerProfile` (`UserId`, optional `CompanyDetailId` FK linking to reused `CompanyDetail`, `StoreName`, `Slug`, `Gstin`, `Pan`, `BusinessType`, `PickupAddressJson`, `KycStatus` enum, `VerificationBadge`, `PayoutProviderAccountId` token, `PayoutAccountLast4`, `RatingAverage`, `RatingCount`, `IsSuspended`) — *never store raw bank account numbers or IFSC secrets in plaintext*
   * `SellerKycDocument` (`SellerProfileId`, `DocumentType`, `S3Key`, `Status`, `RejectionReason`, `ReviewedByUserId`, `ReviewedAtUtc`)
   * `SellerStatusHistory` (`SellerProfileId`, `FromStatus`, `ToStatus`, `Reason`, `ActorUserId`, `ChangedAtUtc`)
3. **Catalog & Inventory**
   * `Product` (`SellerId`, `CategoryId`, `BrandId`, `Title`, `Slug`, `Description`, `Status` Draft/PendingReview/Approved/Rejected/Archived, `RejectionReason`, `AttributesJson`, `CountryOfOrigin`, `ManufacturerDetails`, `RatingAverage`, `RatingCount`, `IsDeleted`)
   * `ProductVariant` (`ProductId`, `Sku`, `VariantLabel` e.g. `"3 kg"`, `PricePaise`, `MrpPaise`, `WeightGrams`, `LengthCm`, `WidthCm`, `HeightCm`, `HsnCode`, `GstRateBps`, `Barcode`, `IsActive`)
   * `ProductImage` (`ProductId`, `VariantId?`, `OriginalS3Key`, `WebpUrl`, `ThumbnailUrl`, `CardUrl`, `ProcessingStatus`, `SortOrder`)
   * `InventoryItem` (`ProductVariantId`, `StockOnHand`, `ReservedQuantity`, `LowStockThreshold`, `RowVersion` concurrency token)
   * `InventoryMovement` (`InventoryItemId`, `Delta`, `Reason` Restock/Reserve/Release/Deduct/Return/Adjustment, `ReferenceType`, `ReferenceId`)
   * `StockReservation` (`InventoryItemId`, `OrderId`, `Quantity`, `ExpiresAtUtc`, `Status` Active/Committed/Released/Expired)
4. **Buyer & Cart**
   * `Address` (`UserId`, `Label`, `RecipientName`, `Phone`, `Line1`, `Line2`, `Landmark`, `City`, `State`, `Pincode`, `IsDefault`)
   * `Cart` (`UserId`, `CouponCode?`, `LastActivityAtUtc`)
   * `CartItem` (`CartId`, `ProductVariantId`, `Quantity`, `AddedAtUtc`)
   * `WishlistItem` (`UserId`, `ProductId`, `Created`)
   * `Coupon` (`Code`, `Scope` Platform/Seller/Category, `SellerId?`, `DiscountType` Percent/Flat, `Value`, `MaxDiscountPaise`, `MinOrderPaise`, `UsageLimit`, `PerUserLimit`, `ValidFromUtc`, `ValidToUtc`, `IsActive`)
   * `CouponRedemption` (`CouponId`, `UserId`, `OrderId`, `DiscountPaise`)
   * `PetProfile` *(Phase 5)* (`UserId`, `Name`, `PetType`, `Breed`, `LifeStage`, `WeightKg`, `DietaryNeedsJson`)
5. **Orders & State Machine**
   * `Order` (`OrderNumber`, `BuyerUserId`, `ShippingAddressSnapshotJson`, `PaymentMethod` Prepaid/COD, `SubtotalPaise`, `DiscountPaise`, `ShippingFeePaise`, `CodFeePaise`, `TotalPaise`, `Status`)
   * `SubOrder` (`OrderId`, `SellerId`, `SubOrderNumber`, `Status` enum covering `PendingPayment`, `PendingConfirmation`, `Confirmed`, `Accepted`, `Packed`, `Shipped`, `OutForDelivery`, `Delivered`, `DeliveryFailed`, `RTOInitiated`, `RTODelivered`, `ReturnRequested`, `ReturnApproved`, `ReturnRejected`, `ReturnPickedUp`, `ReturnReceived`, `Refunded`, `Completed`, `Cancelled`; `SubtotalPaise`, `CommissionPaise`, `TaxTcsPaise`, `TaxTdsPaise`, `SellerNetPaise`, `ReturnWindowEndsAtUtc`, `InvoiceNumber`)
   * `OrderItem` (`SubOrderId`, `ProductVariantId`, `TitleSnapshot`, `VariantSnapshot`, `HsnSnapshot`, `GstRateBps`, `UnitPricePaise`, `MrpPaise`, `Quantity`, `LineTotalPaise`)
   * `OrderStatusHistory` (`SubOrderId`, `FromStatus`, `ToStatus`, `ActorUserId`, `ActorType`, `Note`, `CreatedAtUtc`)
   * `OrderMessage` (`SubOrderId`, `SenderUserId`, `SenderRole`, `Message`, `AttachmentUrl?`, `CreatedAtUtc`)
6. **Payments & Idempotency**
   * `Payment` (`OrderId`, `GatewayName`, `GatewayOrderId`, `AmountPaise`, `Currency`, `Status` Created/Authorized/Captured/Failed/Refunded, `CapturedAtUtc`)
   * `PaymentAttempt` (`PaymentId`, `GatewayPaymentId`, `Method` UPI/Card/Netbanking, `Status`, `FailureCode`, `FailureReason`)
   * `WebhookEvent` (`Provider`, `EventId`, `EventType`, `PayloadHash`, `PayloadJson`, `SignatureVerified`, `ProcessedAtUtc`, `ProcessingStatus`) — *unique index on `(Provider, EventId)`*
   * `Refund` (`PaymentId?`, `SubOrderId`, `ReturnRequestId?`, `AmountPaise`, `Mode` OriginalMethod/UpiPayout/StoreCredit, `GatewayRefundId`, `Status`)
   * `CodRemittance` (`SubOrderId`, `CourierName`, `AwbNumber`, `CollectedAmountPaise`, `RemittedAmountPaise`, `Status` Pending/Remitted/Reconciled, `RemittedAtUtc`, `ReferenceNumber`)
7. **Double-Entry Ledger & Settlements**
   * `LedgerAccount` (`AccountCode`, `AccountType` Asset/Liability/Revenue/Expense, `OwnerType` Platform/Seller/Buyer/Gateway/Courier, `OwnerId?`, `BalancePaise`, `RowVersion`)
   * `LedgerEntry` (`TransactionGroupId`, `LedgerAccountId`, `DebitPaise`, `CreditPaise`, `ReferenceType`, `ReferenceId`, `Description`, `CreatedAtUtc`) — *invariant: sum(debits) == sum(credits) per `TransactionGroupId`*
   * `CommissionRule` (`CategoryId?`, `SellerId?`, `RateBps`, `FixedFeePaise`, `EffectiveFromUtc`, `EffectiveToUtc`)
   * `Settlement` (`SellerId`, `PeriodStartUtc`, `PeriodEndUtc`, `GrossSalesPaise`, `CommissionPaise`, `FeesPaise`, `TcsPaise`, `TdsPaise`, `RefundDeductionsPaise`, `NetPayablePaise`, `Status` Draft/Approved/Paid/Failed)
   * `SettlementItem` (`SettlementId`, `SubOrderId`, `NetAmountPaise`)
   * `Payout` (`SettlementId`, `GatewayPayoutId`, `AmountPaise`, `Status`, `PaidAtUtc`, `FailureReason`)
8. **Fulfilment & Returns**
   * `Shipment` (`SubOrderId`, `CourierProvider`, `CourierName`, `AwbNumber`, `LabelUrl`, `PickupScheduledAtUtc`, `TrackingUrl`, `CurrentStatus`, `NdrCount`, `IsReverse`)
   * `ShipmentEvent` (`ShipmentId`, `StatusCode`, `StatusText`, `Location`, `EventAtUtc`, `RawPayloadJson`)
   * `ReturnRequest` (`SubOrderId`, `BuyerUserId`, `ReasonCode`, `ReasonText`, `EvidenceImageUrlsJson`, `Status`, `AdminDecisionNote`, `ResolvedByUserId`)
   * `ReturnItem` (`ReturnRequestId`, `OrderItemId`, `Quantity`)
9. **Reviews & Trust**
   * `Review` (`ProductId`, `SubOrderId`, `OrderItemId`, `BuyerUserId`, `Rating` 1–5, `Title`, `Body`, `IsVerifiedPurchase`, `SellerReply`, `SellerRepliedAtUtc`, `Status` Published/Hidden)
   * `ReviewMedia` (`ReviewId`, `MediaUrl`, `MediaType`)
   * `SellerRating` (`SellerId`, `SubOrderId`, `BuyerUserId`, `Rating` 1–5, `Comment`)
10. **Platform & Operations**
    * `FeatureFlag` (`Key`, `IsEnabled`, `Description`, `UpdatedByUserId`, `UpdatedAtUtc`)
    * `NotificationTemplate` (`Key`, `Channel` Push/SMS/WhatsApp/Email, `Language` en/hi, `TemplateBody`, `ExternalTemplateId`)
    * `NotificationLog` (`UserId`, `Channel`, `TemplateKey`, `PayloadJson`, `Status`, `ProviderMessageId`, `SentAtUtc`)
    * `DeviceToken` (`UserId`, `Platform` Android/iOS/Web, `Token`, `IsActive`, `LastSeenAtUtc`)
    * `AnalyticsEvent` (`UserId?`, `SessionId`, `EventName`, `PropertiesJson`, `OccurredAtUtc`)

---

### 3.2 Application Layer (`Panacee.Sigma.Application`)

#### New Interfaces (`Common/Interfaces/`)
* `IPaymentGateway` — Create gateway order, verify webhook HMAC signature, fetch payment/refund status, initiate split/route payout.
* `IShippingProvider` — Check pincode serviceability & COD availability, fetch shipping rates, create order/AWB, generate shipping label PDF, schedule pickup, process tracking/NDR/RTO webhooks, create reverse pickup.
* `IMessagingService` — Send SMS / WhatsApp OTPs, COD confirmation prompts, and transactional order updates.
* `IPushNotificationService` — Send FCM push notifications to registered `DeviceToken`s.
* `ISearchService` — Full-text + trigram product search, facet counts, and autocomplete suggestions.
* `IFeatureFlagService` — Cached lookup of runtime feature flags (used by MediatR handlers/endpoints).
* `ISectorConfigService` — Cached active sector configuration, category tree, and dynamic attribute schema validation.
* `ILedgerService` — Atomic double-entry posting (`PostTransactionAsync`) enforcing `Debits == Credits`.
* `IInvoiceService` — Generate GST-compliant SubOrder tax invoice & platform commission invoice PDFs.
* `IOtpService` / Phone Auth extensions on `IIdentityService` — Phone number + OTP login/registration.

#### New CQRS Feature Folders (`Panacee.Sigma.Application/`)
Add MediatR Commands, Queries, DTOs, and FluentValidation Validators for:
`FeatureFlags/`, `Sectors/`, `Categories/`, `Sellers/`, `SellerKyc/`, `Products/`, `Catalog/`, `Inventory/`, `Addresses/`, `Cart/`, `Coupons/`, `Wishlist/`, `Checkout/`, `Orders/`, `SellerOrders/`, `Payments/`, `Webhooks/`, `Shipments/`, `Returns/`, `Reviews/`, `Settlements/`, `Notifications/`, `Analytics/`, `PetProfiles/`, `AdminMarketplace/`.

#### Cross-Cutting Handler Rules
* **Resource Ownership:** Every Seller command/query (`UpdateProduct`, `AdjustStock`, `AcceptSubOrder`, `SchedulePickup`, `GetSettlements`) must verify `SellerProfile.UserId == _user.Id`. Every Buyer command (`GetOrder`, `RequestReturn`, `CancelOrder`) must verify `Order.BuyerUserId == _user.Id`.
* **Dynamic Attribute Validation:** Product create/update validators must validate `AttributesJson` against `Category`'s `AttributeDefinition` schema (required fields, valid enum options, types).
* **Domain Events:** Emit events (`OrderConfirmedEvent`, `SubOrderDeliveredEvent`, `RefundCompletedEvent`, `ReviewCreatedEvent`) to decouple notifications, search indexing, and rating aggregation.

---

### 3.3 Infrastructure Layer (`Panacee.Sigma.Infrastructure`)

1. **Wire PostgreSQL Support (Critical Fix):**
   * Add `Npgsql.EntityFrameworkCore.PostgreSQL` (and `Testcontainers.PostgreSql` for functional tests) to `Panacee.Sigma.Infrastructure.csproj` (already declared in `Directory.Packages.props` under `#if (UsePostgreSQL)`).
   * Update `Infrastructure/DependencyInjection.cs` to detect PostgreSQL connection strings (`Host=`, `Username=`, `Port=`) and call `options.UseNpgsql(...)`, rather than routing everything non-SQL-Server to SQLite.
   * Enable `UsePostgreSQL` / `UseAspire` properly or remove the `#if` conditionals so `AppHost` and `ServiceDefaults` build and run PostgreSQL cleanly.
2. **EF Core Configurations & Indexes:**
   * Add `IEntityTypeConfiguration<T>` classes in `Data/Configurations/` for all new entities.
   * Add `IsRowVersion()` / `UseXminAsConcurrencyToken()` on `InventoryItem` and `LedgerAccount`.
   * Add unique indexes on `WebhookEvent(Provider, EventId)`, `ProductVariant(Sku)`, `SellerProfile(Slug)`, `Category(SectorId, Slug)`, `Coupon(Code)`.
   * Enable `pg_trgm` / PostgreSQL full-text `GIN` indexes on `Product` title/description/brand for fast search.
   * Seed initial `FeatureFlag`s (marketplace flags ON; social/LMS/Ejabberd flags OFF), `Roles` (`Seller`, `Moderator`, `SupportAgent`), `RolePermission`s, and the **Pet Care Sector Configuration** (Appendix A & B of Idea Master) in `ApplicationDbContextInitialiser`.
3. **New Provider Implementations (`Services/`):**
   * `RazorpayPaymentGateway` (implementing `IPaymentGateway`, using secrets from Key Vault / env vars).
   * `ShiprocketShippingProvider` (implementing `IShippingProvider` + static India pincode master table fallback).
   * `PostgresSearchService` (implementing `ISearchService` with EF Core / raw SQL trigram + TSVector).
   * `WhatsAppSmsMessagingService` & `FcmPushService` (consuming `NotificationQueue` via RabbitMQ or direct async worker).
   * `PdfInvoiceService` (GST invoice generation stored in S3 with authenticated download).
4. **New Background Workers (`HostedService`s / Consumers):**
   * `StockReservationExpiryWorker`: releases `StockReservation`s past `ExpiresAtUtc` and restores `InventoryItem.ReservedQuantity`.
   * `CodConfirmationTimeoutWorker`: auto-cancels `PendingConfirmation` COD SubOrders past confirmation window.
   * `OrderSlaAndReturnWindowWorker`: flags/auto-handles overdue seller acceptance/dispatch SLAs; closes `Delivered` → `Completed` when `ReturnWindowEndsAtUtc` passes and triggers ledger release to seller payable.
   * `PaymentReconciliationWorker` (daily): compares gateway settled/captured transactions against `Payment` + `WebhookEvent` + `LedgerEntry`.
   * `SettlementRunnerWorker` (scheduled + admin-triggered): aggregates `Completed` SubOrders, computes commissions/TCS/TDS/refund deductions, creates `Settlement` + `Payout`.

---

### 3.4 Web API Layer (`Panacee.Sigma.Web`)

#### Security Fixes on Existing Endpoints
* Add `.RequireAuthorization()` to `Media.cs`, `RabbitMqMedia.cs`, and `AwsMedia.cs` uploads; restrict `AwsMedia/get/{*key}` so private assets (KYC docs, invoices) require ownership/Admin authorization (use pre-signed short-lived S3 URLs instead of open proxy streaming).
* Gate `Chat.cs` behind `[FeatureFlag("ChatEjabberd")]` + `.RequireAuthorization()`.
* Add `[FeatureFlag(...)]` endpoint filters on `Posts`, `Comments`, `StoriesTables`, `Follows`, `Connections`, `Social`, `Hashtags`, `SavedPostCollections`, `ProfileViews`, `Courses`, `LinkPreviews`.

#### New Endpoint Groups (`Endpoints/`)
Following `EndpointGroupBase` and `{ succeeded, data, message, errors }` envelope:
* **Public / Buyer Browse (AllowAnonymous + Rate Limited):**
  * `/api/FeatureFlags` (client bootstrap flags)
  * `/api/Sectors` & `/api/Categories` (sector schema, category tree, filter definitions)
  * `/api/Catalog` (search, filter, sort, product detail, seller public storefront, pincode serviceability/ETA check)
* **Auth & Buyer:**
  * Extend `/api/Auth/*` with `POST /phone/send-otp`, `POST /phone/verify-otp` (login/register), and `POST /me/export-data` (DPDP Act).
  * `/api/Addresses`, `/api/Cart`, `/api/Wishlist`, `/api/Coupons` (validate/apply), `/api/Checkout`, `/api/Orders` (buyer order list/detail/cancel/invoice/order-messages), `/api/Returns`, `/api/Reviews`, `/api/PetProfiles` (Phase 5), `/api/Notifications` (device token registration + notification feed).
* **Seller:**
  * `/api/Sellers` (register store, profile, store stats), `/api/SellerKyc` (upload docs, status), `/api/Products` (create/edit/submit/CSV bulk upload), `/api/Inventory` (stock adjustments), `/api/SellerOrders` (accept/reject, pack, generate label, schedule pickup, order messages), `/api/Settlements` (earnings, statements, payouts).
* **Webhooks (Anonymous + Cryptographic Signature Verification + Idempotent):**
  * `/api/Webhooks/payments` (gateway payment captured/failed/refunded)
  * `/api/Webhooks/shipping` (courier tracking, NDR, RTO, delivery updates)
  * `/api/Webhooks/media` (internal signed callback from `pythonWorker`)
* **Admin / Ops (Policy-protected):**
  * `/api/Admin/sellers` (KYC review queue, approve/reject/suspend)
  * `/api/Admin/products` (moderation queue, approve/reject/delist)
  * `/api/Admin/orders` (stuck orders, NDR/RTO console, manual cancel/refund)
  * `/api/Admin/returns` & `/api/Admin/disputes`
  * `/api/Admin/settlements` (trigger/approve payout runs, ledger reconciliation report, TCS/TDS export)
  * `/api/Admin/sectors` (manage categories, attributes, commission rules, banners)
  * `/api/Admin/analytics` (KPI dashboard queries)
* **Rate Limiting & Health:**
  * Add rate-limit policies in `Web/DependencyInjection.cs` for `catalog-search`, `checkout-create`, and `cod-otp`.
  * Add health checks in `Panacee.Sigma.ServiceDefaults` for RabbitMQ, S3, Payment Gateway, and Courier API reachability.

---

## 4. Python Media Worker Changes (`pythonWorker/`)

### Current Issues Observed
* `vips_processor/vips_handler.py` (`imgeCompression` → `crop_for_reels`) forces every image to **9:16 (`1080x1920`) JPEG**—which cuts off product packaging on square/landscape product photos.
* `main.py` (`process_message`, L65–72) calls `ch.basic_ack(...)` even inside the `except Exception` block, silently losing failed media jobs.
* `main.py` uploads to S3 with **no notification back to the .NET API** when processing finishes, and configures `CORSMiddleware` with `allow_origins=["*"]`.

### Required Changes
1. **Add `profile` routing in `main.py` & `vips_handler.py`:**
   * Support `profile = "product"` vs `profile = "reel"`.
   * For `"product"`: preserve natural aspect ratio or pad/fit cleanly into **1:1 square** (e.g., `1200x1200` zoom, `600x600` card, `240x240` thumbnail), strip EXIF, and encode as **WebP** (`image/webp`) for fast 4G loading.
   * Keep `"reel"` 9:16 logic unchanged for legacy compatibility.
2. **Completion Callback / Result Queue:**
   * After uploading processed WebP variants to S3, publish a completion message to a `media_completed_events` RabbitMQ queue (or POST a signed request to `/api/Webhooks/media`) with `{ entityType, entityId, variants: { thumb, card, zoom } }`.
3. **Reliability & Security:**
   * Replace blind `basic_ack` on failure with retry count + Dead-Letter Queue (`basic_nack(..., requeue=False)` to DLX) and emit failure status.
   * Restrict FastAPI CORS origins and require an internal API key if FastAPI HTTP endpoints are enabled outside localhost.

---

## 5. Mobile Client Changes (`sigma-platform/`)

### 5.1 Package & Cross-Cutting Infrastructure
* **Add dependencies (`package.json`):** `i18next` + `react-i18next` (English + Hindi localization), `expo-notifications` (FCM push), Payment Gateway React Native SDK (e.g. `react-native-razorpay` or WebView checkout bridge), and `@shopify/flash-list` (or optimized `FlatList` for smooth low-end Android scrolling).
* **Gate off unused heavy subsystems:**
  * In `navigation/index.tsx`: make `EngagementProvider` conditional on `SocialFeedEnabled` feature flag.
  * In `navigation/AuthContext.tsx`: guard `useGroupMembershipSync(user, token)` (L38) behind `ChatEjabberdEnabled` flag; remove `registerEjabberd` from auth flows; add `isSeller` and `sellerKycStatus` state derived from `/api/Identity/roles` and `/api/Sellers/me`.
  * Do not initialize `db/` (`WatermelonDB`) at startup when chat is disabled.
* **Environment & Config:** Add dynamic runtime feature-flag bootstrap (`GET /api/FeatureFlags`) and sector-config caching (`GET /api/Sectors/active`) via TanStack React Query.

### 5.2 Navigation & Auth Overhaul (`navigation/`)
* **Allow Guest Browsing (`navigation/index.tsx`):** Currently unauthenticated users are locked in `AuthStack`. Change `RootNavigator` so unauthenticated users land on `BuyerTabs` (Home, Categories/Search, Cart) and are prompted for Phone-OTP login only at Checkout, Wishlist, Orders, or Profile/Seller actions.
* **Replace `MainTabs.tsx`:**
  * Hide `Reels`, `Learning`, and social `Feed`/`Discover` tabs behind feature flags.
  * **Buyer Mode (`BuyerTabs`):** `Home` · `Categories` · `Cart` (with badge) · `Orders` · `Profile` (with "Switch to Seller Mode" / "Sell on SIGMA" if Seller role).
  * **Seller Mode (`SellerTabs`):** `Dashboard` · `Products` · `Orders` · `Payouts` · `Store Profile`.
  * **Admin Mode (`AdminStack` / `ModeratorTabs`):** Extend existing `features/admin` and `features/moderator` stacks with Seller KYC Review, Product Moderation, Order/NDR/RTO Ops, Returns/Disputes, Settlements, and Banners/Sector Config.
* **Update `AuthStack.tsx`:**
  * Replace/augment email+password login with **Phone + OTP login/signup** as primary flow.
  * Add initial **Language Selection (English / हिंदी)** screen.
  * Replace `BusinessCreateProfileScreen` & `BusinessPaywallScreen` with **Seller KYC Onboarding Wizard** (for sellers) and **Optional Pet Profile** (Phase 5 for buyers).

### 5.3 New Mobile Feature Modules (`features/`)
Add marketplace feature folders alongside existing ones (keeping `shared/` components, `ApiClient.tsx` with JWT refresh rotation, and `AuthStorage` secure store):
* `features/catalog/` — Home (banners, categories, curated collections, "Buy Again"), Search with typeahead, dynamic attribute filter drawer (generated from `AttributeDefinition` schema), Pincode bar.
* `features/product/` — PDP (WebP image carousel, variant weight/pack selector, MRP/discount, seller trust badge, delivery ETA by pincode, return policy summary, verified reviews, Add to Cart / Buy Now).
* `features/sellerStorefront/` — Public seller page with rating, verification badge, and seller catalog.
* `features/cart/` — Multi-seller grouped cart, quantity controls, coupon input, free-shipping threshold nudge.
* `features/checkout/` — Address book + pincode validation, payment selector (UPI/Card/Netbanking vs COD with risk/limit check), COD OTP/WhatsApp confirmation modal, gateway checkout integration.
* `features/orders/` — Order list, SubOrder-level tracking timeline (`Confirmed → Packed → Shipped → Out for delivery → Delivered`), GST invoice download, one-tap reorder, order-scoped `OrderMessage` chat, Cancel & Return request flow with photo upload.
* `features/seller/` — KYC submission + status tracker, 2-minute Mobile Product Listing form (auto-rendered from category `AttributeDefinition`s + multi-photo picker), CSV upload trigger, Order Inbox (Accept/Reject, Pack, Label PDF share/print, Schedule Pickup), Returns response, Earnings & Settlement statement.
* `features/pets/` *(Phase 5)* — "My Pets" profile manager driving personalized Home/Search filters & refill reminders.
* `features/admin/` *(Extended)* — Add screens for Seller KYC queue, Product moderation queue, Order/NDR/RTO intervention, Refund/Dispute actions, and Settlement approval.

### 5.4 Secondary Web App (`src/Panacee.Sigma.MobileApp/`)
* Currently a boilerplate React 19 + Vite counter app.
* **v1 Decision:** Keep deprioritized (do not invest in buyer web). Optionally repurpose later as a desktop **Admin Ops & Seller Portal** (bulk CSV upload, thermal shipping label printing, settlement reconciliation tables) if Expo Web proves cumbersome for ops teams.

---

## 6. Infrastructure, CI/CD & Testing Changes

### 6.1 Hosting & CI/CD Alignment (`.gitlab-ci.yml` & `infra/`)
* **Resolve Deployment Split (Open Decision `Q7`):**
  * Current `.gitlab-ci.yml` deploys only the .NET API via SCP/SSH to **Windows IIS** (`sigma.trektrail.in`), with `server_crash_log.txt` showing port 5000 collisions, while `infra/` has Azure Bicep and `AppHost` targets containers + PostgreSQL.
  * **Required Changes:**
    1. Deploy and supervise **all 4 production services** coherently: `.NET 10 Web API`, `PostgreSQL`, `RabbitMQ`, and `pythonWorker` (plus scheduled/hosted background jobs).
    2. Fix `.gitlab-ci.yml` so the `Test` stage actually runs `dotnet test` and fails the build on errors, and eliminate port 5000 collision issues on IIS (or migrate to Linux containers / Azure App Service + PostgreSQL Flexible Server).
    3. Provision managed backups with daily restore verification, Azure Key Vault / environment secret injection (zero secrets in `appsettings*.json` or git), and OpenTelemetry + Serilog alerting for webhook failures and payment reconciliation mismatches.

### 6.2 Testing Expansion (`tests/` & `playWright/`)
* **Keep existing tests** (`Domain.UnitTests`, `Application.UnitTests`, `Application.FunctionalTests`, `Web.AcceptanceTests`, `playWright/`) to ensure legacy SIGMA flows don't break when flags are toggled.
* **Add mandatory marketplace test suites:**
  * **Domain/Unit:** `SubOrder` state-machine transition guards, paise/commission/TCS/TDS math, `LedgerEntry` zero-sum invariant (`Debits == Credits`), COD eligibility & risk scoring.
  * **Functional/Concurrency (`Application.FunctionalTests` with Testcontainers PostgreSQL):** Concurrent checkout stock reservation (assert zero overselling), idempotent duplicate `WebhookEvent` replay (assert single capture/refund), seller ownership isolation (`403` when Seller A edits Seller B's product/order).
  * **E2E (`playWright/`):** Seller KYC → Admin approval → Product create & moderate → Guest browse → Phone OTP → Cart & Prepaid/COD checkout → Order accept/ship/deliver → Return/refund → Settlement run.

---

## 7. Quick Checklist of Minor & Hygiene Changes

- [ ] Delete `D:\sigma-main\src\Application\` duplicate folder.
- [ ] Delete or uncomment/clean `D:\sigma-main\src\Panacee.Sigma.Web\Endpoints\Users.cs`.
- [ ] Guard `PUT /api/Identity/self-role` and `TestEndpoints.cs` behind Development-only checks.
- [ ] Fix `PostConfigure<IdentityOptions>` in `Infrastructure/DependencyInjection.cs` so production password complexity applies.
- [ ] Restore `AllowedOrigins` check in `Web/DependencyInjection.cs` CORS policy.
- [ ] Remove `PendingModelChangesWarning` suppression in `Infrastructure/DependencyInjection.cs`.
- [ ] Update `SIGMA_ARCHITECTURE_AND_SYSTEM_MANUAL.md` after Phase 1 to fix discrepancies (`34` entities including `UserGroupMembership`, actual `PostType` enum values, and removing the false "catalog model exists" claim).
- [ ] Add `expo-notifications`, `i18next`/`react-i18next`, and gateway SDK to `sigma-platform/package.json`.
- [ ] Add `en` and `hi` translation JSON files and localize all marketplace strings in `sigma-platform`.
- [ ] Add static India pincode dataset + seed script for the pilot city cluster & Pet Care `SectorConfiguration` YAML/JSON.

---

## 8. Mapping Changes to the 5 Delivery Phases

| Phase | Architectural Changes Executed |
| :--- | :--- |
| **Phase 1: Foundation** | Security/hygiene fixes, wire PostgreSQL, `FeatureFlag` system (social/LMS/Ejabberd OFF), `Seller` role & `AccountType`, Phone OTP, `SellerProfile` + `SellerKycDocument` + Admin approval queue, Expo `BuyerTabs`/`SellerTabs`/Guest shell + EN/HI toggle. |
| **Phase 2: Catalog & Discovery** | `Sector`/`Category`/`AttributeDefinition`/`Brand` config, `Product`/`ProductVariant`/`ProductImage`/`InventoryItem`, `pythonWorker` 1:1 WebP profile + completion callback, Postgres FTS/trigram search, CSV bulk upload, Admin moderation queue, Pincode serviceability check, Buyer Home/Search/PDP/Storefront UI. |
| **Phase 3: Cart, Checkout & Orders** | `Address`, `Cart`, `Coupon`, `Order`/`SubOrder`/`OrderItem`, `StockReservation` + expiry worker, `IPaymentGateway` + signed idempotent `WebhookEvent`, COD OTP/call-back confirmation + risk/limit checks, Seller Order Inbox, GST invoice generation. |
| **Phase 4: Fulfilment, Money & Trust** | `IShippingProvider` (AWB, labels, pickup, tracking/NDR/RTO webhooks), `ReturnRequest` + `Refund` + `CodRemittance`, double-entry `LedgerAccount`/`LedgerEntry`, `CommissionRule`, `Settlement`/`Payout` + reconciliation worker, `Review`/`SellerRating`, `OrderMessage`, Admin disputes/ops console. |
| **Phase 5: Retention & Hardening** | `PetProfile` + personalized filters, one-tap reorder & subscribe-and-save, `Wishlist`, full Hindi copy, `AnalyticsEvent` + Admin KPI dashboards, DPDP export/deletion, load testing, security audit, app-store & production runbook readiness. |
