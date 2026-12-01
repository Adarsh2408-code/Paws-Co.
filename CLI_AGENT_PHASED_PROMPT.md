# CLI Agent Prompt Pack — Convert SIGMA into the Vertical Marketplace

> **What this is:** a ready-to-paste prompt set for your CLI coding agent (Claude Code or similar) to transform the existing SIGMA app into the marketplace described in `MARKETPLACE_IDEA_MASTER.md`.
> **How to use it:**
> 1. Put these three files in the repo (e.g. under `docs/`): `SIGMA_ARCHITECTURE_AND_SYSTEM_MANUAL.md`, `MARKETPLACE_IDEA_MASTER.md`, and this file.
> 2. Start the agent at the repo root on a **new branch** (e.g. `feature/marketplace`).
> 3. Paste **PART A** once at the start of the session (re-paste it if you start a fresh session).
> 4. Paste **one phase at a time**. Review the agent's report, run the app and tests yourself, commit, then paste the next phase.
> 5. If a phase is too large for one session, tell the agent: *"Continue the same phase from where you stopped; do not restart."*

**Phases at a glance**

| Phase | Theme |
| :--- | :--- |
| 1 | Audit, feature flags, roles, seller onboarding, marketplace app shell |
| 2 | Catalogue, media, search and discovery |
| 3 | Cart, checkout, orders, payments (prepaid + COD) |
| 4 | Fulfilment, returns, ledger/settlements, reviews, support |
| 5 | Trust, growth, localisation, hardening and launch readiness |

---

# PART A — MASTER CONTEXT (paste first, every session)

```text
=== PART A START ===

ROLE
You are a senior full-stack engineer and technical lead. You are converting an existing app called SIGMA into a vertical e-commerce marketplace (Flipkart-style multi-seller marketplace focused on ONE product field; default launch sector: pet care; the sector must be configuration-driven, not hard-coded).

SOURCES OF TRUTH (read these before writing code)
1. docs/MARKETPLACE_IDEA_MASTER.md  -> what we are building and why (product, flows, money rules, scope, non-goals).
2. docs/SIGMA_ARCHITECTURE_AND_SYSTEM_MANUAL.md -> how the current codebase is structured.
3. The actual code in the repository. The manual may be out of date or wrong in places (example: it claims a catalogue data model exists, but its entity list shows no Product/Cart/Order entities). When code and docs disagree, trust the code, report the difference, and propose a doc fix.

CURRENT STACK (per the manual; verify in code)
- Backend: ASP.NET Core 10 Clean Architecture (projects Panacee.Sigma.Domain / Application / Infrastructure / Web / AppHost / ServiceDefaults), MediatR CQRS with 5 pipeline behaviours (logging, unhandled exception, authorization, validation, performance), FluentValidation, EF Core 10 with PostgreSQL/SQLite/SQL Server, ASP.NET Identity with bearer tokens, Minimal APIs via EndpointGroupBase classes, standard response envelope { succeeded, data, message, errors }, rate limiters, Serilog, Scalar docs.
- Workers: Python FastAPI media worker (FFmpeg, PyVips) fed by RabbitMQ queues; S3/ImageKit storage; ScheduledPostsPublisher BackgroundService.
- Mobile: sigma-platform/ (Expo SDK 54, React Native 0.81, TypeScript, TanStack Query v5, AsyncStorage + SecureStore, feature modules such as auth, feed, reels, create, discover, learning, social, admin, moderator).
- Existing social features (feed, reels, stories, follow/connections, XMPP chat, learning) must stay in the codebase but be hidden behind feature flags. DO NOT DELETE THEM.

TARGET PRODUCT (summary of the Idea Master)
- Buyers browse/search a focused catalogue, add multi-seller carts, pay prepaid (UPI/cards) or COD (with confirmation), track orders, return/refund, review.
- Sellers (local shops/brands) register with KYC, get approved, list products with category-specific attributes, receive and fulfil orders, see settlements.
- Admins approve sellers/products, manage orders/refunds/disputes/settlements.
- Order model: Order -> SubOrder (per seller) -> OrderItem. Money = integer paise (long). Ledger-based accounting. Payments confirmed ONLY by verified provider webhooks. All external callbacks idempotent.

HARD RULES
1. Additive changes only. Do not break existing SIGMA behaviour when feature flags are ON. Do not delete existing entities, migrations, endpoints or screens.
2. Follow existing conventions: Clean Architecture layering, CQRS commands/queries with validators, EndpointGroupBase route groups, response envelope, BaseAuditableEntity for auditable entities, Fluent API configurations in Data/Configurations, existing naming and folder structure. Look at 2-3 existing features and mirror them.
3. EF Core migrations must work for SQLite (dev) AND PostgreSQL (prod); avoid provider-specific SQL unless guarded. Name migrations clearly, e.g. YYYYMMDDHHMMSS_Marketplace_PhaseN_<Topic>.
4. Money: integer paise (long) everywhere. Never floating point. Define a Money helper/value object and rounding rules. Tax (GST) breakdown stored explicitly.
5. Security: no secrets in code or committed config; use environment variables/user-secrets and provide .env.example/appsettings templates. Never store card data. Never store raw bank account numbers (store provider token/reference + last 4 only). Verify every webhook signature. Enforce ownership checks (a seller can only access their own products/orders; a buyer only their own cart/orders/addresses). Add rate limits to auth/OTP/checkout/search endpoints.
6. Third-party providers (payments, shipping, messaging, search) go behind interfaces in Application (IPaymentGateway, IShippingProvider, IMessagingService, ISearchService) with: (a) a real adapter skeleton using sandbox/test credentials read from config and (b) a fake/in-memory adapter used in tests and local dev. Do not hard-wire a vendor into domain/application logic.
7. Idempotency and concurrency: stock reservation, payment capture, refunds, webhooks, settlement runs must be safe to retry and safe under concurrent requests (use unique constraints, idempotency keys, transactions, row versioning/optimistic concurrency where relevant).
8. Every state change on orders/payments/returns/settlements writes a history/audit record.
9. Tests: use the test frameworks already present in the repo (inspect tests/ folders first). Each phase must add unit tests for domain/application logic and integration tests for key endpoints. The existing tests must still pass.
10. Do not run destructive commands (dropping databases, force-push, deleting folders) without explicit confirmation from me. Never touch production config, the IIS deployment, or real payment/shipping credentials.
11. No scope creep: follow the non-goals in the Idea Master (no live animals, no prescription medicines, no own warehouses, no cross-border, no social features in the buyer UI).
12. Prefer small, reviewable commits with clear messages. Do not commit generated binaries or secrets.

WORKING METHOD FOR EVERY PHASE
Step 1 - PLAN: read the relevant docs and code, then write docs/marketplace/phase-N-plan.md containing: tasks, files you expect to touch, data model changes, endpoints, risks, and assumptions. Show me a short summary and then proceed unless something is BLOCKING (ask at most the blocking questions, with a recommended default for each).
Step 2 - BUILD in vertical slices (domain -> application -> infrastructure -> API -> mobile/admin UI -> tests). Run build and tests after each slice.
Step 3 - VERIFY: run the full build and the entire test suite; run the backend and exercise the main flows through the API (Scalar or scripted calls) and, where possible, the mobile app in the simulator/web. Fix failures.
Step 4 - DOCUMENT: update docs/marketplace/DECISIONS.md (every assumption/decision with reason), update API notes, update the manual sections you changed (or add docs/marketplace/ADDENDUM.md), and update the Idea Master only if a product decision changed.
Step 5 - REPORT using exactly this format, then STOP and wait for my approval:
  A. What was built (bullets)
  B. Files/migrations added or changed (grouped)
  C. How to run and test it (exact commands, seed data, test accounts)
  D. Acceptance criteria: each item PASS / PARTIAL / FAIL with evidence
  E. Deviations from the plan and assumptions made
  F. Known issues / tech debt / things I should decide
  G. Suggested next-phase prerequisites
NEVER start the next phase on your own.

WHEN UNSURE
Choose the safest reasonable default, record it in DECISIONS.md, and continue. Ask me only when a decision is blocking, irreversible, or has legal/financial consequences.

CONFIRMATION
Reply with: (1) a 10-line summary of your understanding of the project, (2) the list of docs you read, (3) any discrepancies noticed between the docs and the code so far, then wait for the phase prompt.

=== PART A END ===
```

---

# PHASE 1 — Audit, Foundation, Roles, Seller Onboarding, Marketplace Shell

**Outcome to demo:** a seller registers and submits KYC, an admin approves them, and the mobile app opens as a marketplace (home/categories/cart/orders/account) with social features hidden by flags. Sector config is loaded from data.

```text
=== PHASE 1 START ===

OBJECTIVE
Lay the marketplace foundation without breaking SIGMA: audit the repo, add feature flags, extend roles/accounts for buyers and sellers, build seller onboarding + admin approval, introduce sector configuration, and create the marketplace navigation shell in the mobile app.

TASK 1.1 - REPO AUDIT AND BASELINE
- Build backend, run all existing tests, run the mobile app (or at least type-check/lint). Record results.
- Produce docs/marketplace/phase-1-audit.md covering: (a) list of projects/folders and what they do, (b) verification of the manual's claims vs code, especially: any existing Product/Catalog/Cart/Order/Payment entities, the actual EndpointGroupBase classes, auth flow (email OTP? phone?), test frameworks and how to run them, mobile folder structure and navigation library (expo-router or react-navigation) and where tabs are defined, (c) failing tests/build warnings that already exist, (d) anything risky for the marketplace (hard-coded URLs, missing indexes, N+1 queries in feed code, insecure defaults).
- Fix only blockers needed to build/test. Log all other issues in the audit file.

TASK 1.2 - FEATURE FLAGS
Backend:
- Entity FeatureFlag (Key unique, IsEnabled, Description, Audience: All/Admin/Beta, UpdatedBy). Seed defaults: social_feed=false, reels=false, stories=false, connections=false, learning=false, xmpp_chat=false, marketplace=true, cod=true, seller_onboarding=true, hindi_ui=true.
- Service IFeatureFlagService (cached, invalidated on update). Endpoint GET /api/FeatureFlags (public, returns flags safe for clients), PUT /api/Admin/FeatureFlags/{key} (admin only, audited).
- Guard existing social endpoints so disabled features return 404/403 with a clear envelope message (without removing the code).
Mobile:
- Fetch flags at app start (cache with fallback defaults). Provide useFeature(key) hook and <FeatureGate> component. Hide social tabs/screens when flags are off.

TASK 1.3 - ACCOUNTS, ROLES, PERMISSIONS
- Extend AccountType with Seller (keep General/Creator/Business). Add roles: Buyer (default for new users), Seller, SellerStaff (optional, can be stub), SupportAgent, Ops. Keep Administrator. Seed roles idempotently.
- Add permissions to the RolePermission matrix: seller.approve, seller.suspend, product.moderate, order.view_all, order.refund, settlement.run, settlement.approve, sector.configure, featureflag.manage.
- Phone-number sign-in: add phone number to profile and OTP login/registration flow behind IMessagingService (fake adapter prints OTP to log in dev; real adapter skeleton for SMS provider). Keep existing email auth working. Apply rate limits (reuse auth-otp limiter).
- Buyer profile basics: name, phone, language preference (en/hi), default address placeholder.

TASK 1.4 - SECTOR CONFIGURATION
- Entities: Sector, Category (tree: ParentId, Slug, Name JSON for translations, ReturnWindowDays, CommissionBps, IsActive, SortOrder, IconUrl), AttributeDefinition (CategoryId nullable for common attrs, Key, Label JSON, Type [text, number, select, multiselect, boolean, date, brand], IsRequired, IsFilterable, Options JSON, SortOrder), Brand (Name, Slug, LogoUrl, IsVerified).
- Seed loader that reads a sector YAML/JSON file (see Appendix A of the Idea Master: pet-care) and creates/updates the sector idempotently (upsert by slug). Put the pet-care file at src/.../SeedData/sectors/pet-care.json (or .yaml).
- Endpoints: GET /api/Sectors/active, GET /api/Categories/tree, GET /api/Categories/{slug}/attributes (public); admin CRUD for categories/attributes/brands (permission sector.configure).
- Unit tests for the seed upsert and category tree building.

TASK 1.5 - SELLER ONBOARDING AND KYC
Domain/Data:
- SellerProfile: Id, UserId (unique), CompanyDetailId (nullable link to existing CompanyDetail), StoreName, Slug (unique), Description, LogoUrl, BannerUrl, ContactPhone, ContactEmail, GSTIN (nullable), PAN (nullable, treat as sensitive), BusinessType (Individual/Proprietorship/Partnership/Pvt Ltd/Other), RegisteredAddress, KycStatus (Draft, Submitted, UnderReview, Approved, Rejected, Suspended), KycRejectionReason, PayoutAccountRef (provider token only), PayoutAccountLast4, AverageRating, RatingCount, IsVerifiedBadge, ReviewedBy, ReviewedAt.
- SellerPickupAddress: SellerId, Label, ContactName, Phone, AddressLine1/2, City, State, Pincode, IsDefault.
- SellerKycDocument: SellerId, Type (GST certificate, PAN card, shop licence, cancelled cheque, ID proof), FileUrl (private S3 object, access via short-lived signed URL only), Status, ReviewerNote.
- SellerStatusHistory: SellerId, From, To, Reason, ChangedBy, ChangedAt.
- Encrypt or mask PAN/GSTIN at rest if feasible (ASP.NET Data Protection) and never log them.
Application/API (new endpoint group /api/Sellers):
- POST /api/Sellers/apply (creates Draft or Submitted profile for the current user; assigns no seller permissions until approved)
- GET/PATCH /api/Sellers/me, POST /api/Sellers/me/submit, POST /api/Sellers/me/pickup-addresses, document upload using existing S3 presigned-URL service (private bucket path/prefix)
- Public: GET /api/Sellers/{slug} (only Approved sellers; hides sensitive fields)
- Admin: GET /api/Admin/Sellers?status=..., GET /api/Admin/Sellers/{id}, POST /api/Admin/Sellers/{id}/approve | reject | suspend | reinstate (permission seller.approve / seller.suspend), all audited and writing SellerStatusHistory.
- On approval: add Seller role to the user; on suspend: remove access to seller endpoints (authorization policy IsApprovedSeller).
- Notifications: for now, call IMessagingService/IEmailSender for approval/rejection (fake adapter in dev).
- Validation: GSTIN format check (15 chars pattern), PAN format check, pincode 6 digits, phone Indian format. Provide clear errors.
- Tests: ownership rules, state transitions (invalid transitions rejected), only Approved sellers public, sensitive fields never leaked.

TASK 1.6 - MOBILE: MARKETPLACE SHELL + ONBOARDING
- New bottom-tab structure (when flag marketplace=true): Home, Categories, Cart, Orders, Account. Seller users see an extra "Seller" tab (or a switch in Account) leading to the seller area.
- Screens (functional but simple, real API calls, loading/empty/error states, English strings through an i18n layer ready for Hindi in Phase 5):
  * Role selection after sign-up: "I want to buy" / "I want to sell".
  * Phone OTP login screen; keep email login.
  * Seller registration wizard: business info -> GST/PAN -> pickup address -> documents -> review & submit; status screen showing Draft/Submitted/UnderReview/Approved/Rejected with reason.
  * Categories screen from /api/Categories/tree.
  * Placeholder Home/Cart/Orders screens (wired in later phases).
- Admin area (existing admin module): Seller approvals list + detail with document viewer (signed URLs), approve/reject/suspend with reason; Feature flags screen; Category/attribute management (basic forms or JSON editor is acceptable for MVP).
- Keep the existing admin/moderator screens working.

TASK 1.7 - TESTS, DOCS, SEED
- Seed: one admin, one support agent, two buyers, three sellers (one Approved, one Submitted, one Rejected), full pet-care categories/attributes.
- Add docs/marketplace/README.md with local setup, env vars, seed accounts, and how to toggle flags.

ACCEPTANCE CRITERIA (all must be PASS/PARTIAL/FAIL in your report)
1. Backend builds; all pre-existing tests pass; new tests pass.
2. With social flags OFF, mobile shows only marketplace navigation; with flags ON, legacy features still work.
3. A new user can register by phone OTP (fake adapter) and choose buyer or seller.
4. A seller can complete the registration wizard, upload documents, and submit; admin sees them in the queue, reviews documents, and approves or rejects with reason; the seller sees the status update.
5. Non-approved sellers cannot call seller-only endpoints; sellers cannot see other sellers' data.
6. Sector pet-care is seeded from a data file idempotently; category tree and attributes endpoints return correct data; running the seed twice creates no duplicates.
7. Sensitive seller fields are masked/encrypted and absent from logs and public responses.
8. DECISIONS.md, phase-1-audit.md, phase-1-plan.md and README.md exist and are accurate.

Then produce the report in the required format and STOP.

=== PHASE 1 END ===
```

---

# PHASE 2 — Catalogue, Media, Search and Discovery

**Outcome to demo:** sellers list products with category-specific attributes and images; admin moderates; buyers browse, search, filter and open product pages with pincode delivery check.

```text
=== PHASE 2 START ===

PREREQUISITE
Phase 1 is merged/committed and its tests pass. Re-read docs/marketplace/DECISIONS.md and phase-1 report notes.

OBJECTIVE
Build the full catalogue (products, variants, inventory, images), seller product tools, admin moderation, and buyer discovery (home, category listing, search, filters, product detail, seller storefront).

TASK 2.1 - DOMAIN AND DATA MODEL
- Product: Id, SellerId, CategoryId, BrandId (nullable), Title, Slug, Description, Highlights (JSON list), AttributesJson (validated against AttributeDefinition for the category), Status (Draft, PendingReview, Active, Rejected, Suspended, Archived), RejectionReason, CountryOfOrigin, ManufacturerInfo, ShelfLifeInfo (optional), AverageRating, RatingCount, SearchText (denormalised), CreatedAt/UpdatedAt via auditable base.
- ProductVariant: Id, ProductId, Sku (unique per seller), VariantLabel (e.g. "1 kg", "Chicken flavour 3 kg"), OptionValuesJson, MrpPaise, SellingPricePaise, WeightGrams, LengthMm/WidthMm/HeightMm, HsnCode, GstRateBps, Barcode (optional), IsActive, SortOrder. Constraint: SellingPrice <= MRP, > 0.
- ProductImage: ProductId, VariantId (nullable), OriginalUrl, MediumUrl, ThumbUrl, SortOrder, IsPrimary, ProcessingStatus (Pending, Done, Failed).
- InventoryItem: VariantId (unique), QuantityOnHand, QuantityReserved, LowStockThreshold, RowVersion. InventoryMovement: VariantId, Delta, Reason (Initial, Sale, Cancel, Return, Adjustment, Reservation, ReservationRelease), RefType/RefId, CreatedBy, CreatedAt.
- Indexes: (CategoryId, Status), (SellerId, Status), Sku, Slug, trigram/full-text index on search text (PostgreSQL) with a SQLite-friendly fallback (LIKE). Put provider-specific index creation behind checks so SQLite migrations still work.
- Also add Report target support for Product and Seller (extend enum, keep existing values).

TASK 2.2 - SELLER PRODUCT MANAGEMENT (API under /api/Products and /api/Inventory; seller policy IsApprovedSeller)
- POST /api/Products (draft), PUT/PATCH /api/Products/{id}, POST /api/Products/{id}/submit, POST /api/Products/{id}/archive, GET /api/Products/mine (paged, filter by status).
- Variants CRUD under /api/Products/{id}/variants; inventory adjust endpoint with reason; inventory movements history.
- Attribute validation: required attributes per category must be present and typed correctly; reject unknown option values.
- Bulk upload: POST /api/Products/bulk-import (CSV upload) -> validates rows, returns a row-level error report, creates drafts for valid rows; provide a downloadable CSV template per category (GET /api/Categories/{slug}/import-template).
- Rules: editing price/title of an Active product is allowed (price change audited); changing category or key attributes sends it back to PendingReview. Seller can't activate products without admin approval unless the seller is flagged TrustedSeller (add boolean, default false).
- Tests: ownership, attribute validation, price rules, state machine, bulk import errors.

TASK 2.3 - IMAGES (reuse the media pipeline)
- Presigned upload for product images using existing IAwsMediaService. Add a product-image processing profile to the Python worker/RabbitMQ flow: square-ish crop/pad to 1:1, WebP output, sizes: original (capped), medium 800px, thumb 240px; strip EXIF; reject files over a size limit. Publish a job per image; worker updates status via the existing callback mechanism (inspect how video/image completion is handled today and mirror it).
- Enforce limits: max 8 images per product, min 1 primary image before submit.
- Add worker tests/smoke script. Keep existing image/video queues working.

TASK 2.4 - ADMIN MODERATION
- GET /api/Admin/Products?status=PendingReview (permission product.moderate), GET detail, POST approve | reject (with reason) | suspend | reinstate. Audit every action. Notify seller (fake adapter).
- Checklist helpers on the admin screen: prohibited-item keyword scan (configurable list from the sector config: live animals, prescription medicines...), missing legal-metrology fields (net quantity, MRP, manufacturer) flagged as warnings.
- Catalogue Report handling: product/seller reports show in the existing moderation queue.

TASK 2.5 - BUYER DISCOVERY APIS (public under /api/Catalog; cache where safe)
- GET /api/Catalog/home (banners from a simple Banner entity managed by admin, category shortcuts, featured collections, new arrivals, top-rated, 'buy again' for authenticated users once orders exist).
- GET /api/Catalog/products?categorySlug&q&brand&minPrice&maxPrice&rating&sort&page&pageSize&attr[key]=value -> paged results with facet counts (brands, price buckets, filterable attributes of that category). Only Active products from Approved, non-suspended sellers, with at least one in-stock variant (show out-of-stock products optionally with a flag).
- GET /api/Catalog/products/{slug} -> product detail with variants, images, attributes, seller summary, rating summary, return policy text derived from category config.
- GET /api/Catalog/search/suggest?q= -> product/category/brand suggestions.
- GET /api/Catalog/products/{slug}/serviceability?pincode= -> uses IShippingProvider.CheckServiceability (fake adapter returns deliverable + ETA + COD availability from a small seeded pincode table; real adapter skeleton for the aggregator).
- GET /api/Sellers/{slug}/products -> storefront listing.
- Implement ISearchService with a Postgres full-text/trigram implementation and a simple SQLite fallback; keep ranking simple: text relevance, in-stock, rating, recency. Add a small synonym/Hinglish mapping hook (e.g. 'kutta' -> dog) driven by a data file.
- Performance: avoid N+1 queries (projection DTOs, AsNoTracking), add pagination caps, add response caching for home/category endpoints (short TTL), and measure p95 locally with a seeded dataset of at least 2,000 products (add a seed script).

TASK 2.6 - MOBILE (BUYER)
- Home: banners, category grid, featured rows, search bar.
- Category listing: infinite scroll, sort sheet, filter sheet (price, brand, rating, category attributes from /attributes), applied-filter chips, empty/error states.
- Search: suggestions, recent searches (local), results screen reusing listing component.
- Product detail: image gallery (zoom), variant selector, price/MRP/discount, stock state, pincode check (remember last pincode), seller card with verified badge, highlights, attributes table, return policy, rating summary placeholder (reviews in Phase 4), 'Add to cart' button wired in Phase 3 (disabled placeholder is OK).
- Seller storefront screen.
- Performance: image placeholders, lazy loading, memoised list items, React Query caching, skeleton loaders.

TASK 2.7 - MOBILE (SELLER)
- Product list with status chips; create/edit product wizard driven by the category's attribute definitions (dynamic form); variant editor; image picker with compression (existing expo-image-manipulator), upload progress and processing status; stock quick-update screen; CSV import screen (upload + error report view).

TASK 2.8 - MOBILE (ADMIN)
- Moderation queue list/detail with approve/reject and reason; banner management (basic).

ACCEPTANCE CRITERIA
1. A seller can create a product with variants, images and attributes, submit it, and admin can approve/reject with reasons; rejected sellers/products behave per rules.
2. Images are processed by the worker into WebP medium/thumb sizes and appear in the app; failures are visible and retryable.
3. Buyers can browse by category, search (including a synonym/Hinglish example), filter by attributes/price/brand, sort, and paginate; facets are correct.
4. Product page shows correct variants/pricing/stock; pincode check returns deliverability/ETA/COD info via the fake provider.
5. Only Active products from Approved sellers are visible publicly; suspended sellers' products disappear.
6. Bulk CSV import returns accurate per-row errors and creates drafts for valid rows.
7. Catalogue list endpoints meet p95 < 500 ms on the 2,000-product seed (report measured numbers).
8. Tests: unit + integration for catalogue rules, authorization, search/filters; all earlier tests still pass.
9. Docs updated (DECISIONS.md, API notes, import template description).

Produce the report and STOP.

=== PHASE 2 END ===
```

---

# PHASE 3 — Cart, Checkout, Orders and Payments (Prepaid + COD)

**Outcome to demo:** a buyer builds a multi-seller cart, enters an address, pays by UPI/card (sandbox) or places a COD order with confirmation; sellers see and accept their sub-orders; stock never oversells; invoices are generated.

```text
=== PHASE 3 START ===

PREREQUISITE
Phases 1-2 complete, tests green. Re-read DECISIONS.md and the Idea Master sections 9 (order/payment/money flows) and 11.

OBJECTIVE
Implement addresses, serviceability, cart, coupons, checkout, order/sub-order model with a strict state machine, stock reservation, payments through a gateway abstraction with verified webhooks, COD with confirmation, GST-aware pricing, invoices, and buyer/seller/admin order screens.

TASK 3.1 - MONEY, TAX AND PRICING FOUNDATION
- Create a Money helper (long paise) with safe add/subtract/percentage (basis points) and explicit rounding (round half up) and unit tests, including GST splits.
- GST: per variant GstRateBps and HSN. Prices are GST-inclusive for buyers (MRP convention). Order lines store: unit price, quantity, taxable value, tax amount, tax rate, and split into CGST/SGST (intra-state) or IGST (inter-state) based on seller state vs delivery state. Add a pure PricingService (no I/O) that, given cart lines + address + coupon + shipping fee rules, returns an itemised breakdown (subtotal, discounts, shipping, COD fee, tax, grand total). Heavily unit test it.
- Shipping fee rules (configurable via sector config / settings): free shipping above a threshold, else flat fee or slab by weight (aggregator rate integration comes in Phase 4). COD fee configurable (can be 0).

TASK 3.2 - ADDRESSES AND SERVICEABILITY
- Address entity: UserId, Name, Phone, Line1, Line2, Landmark, City, State, Pincode, IsDefault, Type(Home/Work/Other). CRUD under /api/Addresses with ownership checks, pincode/state validation using a seeded India pincode->district/state table (small starter dataset + importer script).
- Serviceability check at checkout: IShippingProvider.CheckServiceability(sellerPickupPincode, deliveryPincode, weight, isCod) -> deliverable, ETA days, codAvailable, estimated shipping cost.

TASK 3.3 - CART
- Server-side Cart per user (Cart, CartItem with VariantId, Quantity, AddedAt, PriceAtAddPaise for change detection). Endpoints: GET /api/Cart, POST /api/Cart/items, PATCH /api/Cart/items/{id}, DELETE /api/Cart/items/{id}, POST /api/Cart/merge (guest cart merge after login; support a guest cart stored locally on device).
- Cart validation response flags: price changed, out of stock, quantity capped by stock/max-per-order, seller suspended, product inactive, not deliverable to selected pincode.
- Group cart by seller in the response with per-seller shipping and totals.
- Coupons: Coupon (Code, Type Percent/Flat, Value, MaxDiscountPaise, MinOrderPaise, StartsAt, EndsAt, UsageLimitTotal, UsageLimitPerUser, ApplicableCategoryIds, FundedBy Platform/Seller, IsActive) and CouponRedemption (unique per order). Endpoints: POST /api/Cart/apply-coupon, DELETE /api/Cart/coupon. Admin CRUD for platform coupons. Validate and re-validate at checkout.

TASK 3.4 - ORDER MODEL AND STATE MACHINE
- Entities: Order (BuyerId, OrderNumber human-friendly unique e.g. PC-2611-000123, AddressSnapshot JSON, PaymentMethod Prepaid/COD, TotalPaise, DiscountPaise, ShippingPaise, CodFeePaise, TaxPaise, Status, CreatedAt, IdempotencyKey unique per user), SubOrder (OrderId, SellerId, SubOrderNumber, Status, Subtotal/Tax/Shipping/Discount/Total, CommissionBps snapshot, PlacedAt, AcceptedAt, DeliveredAt, ReturnWindowEndsAt), OrderItem (SubOrderId, VariantId, ProductSnapshot JSON [title, image, sku, attributes], Quantity, UnitPricePaise, MrpPaise, Tax fields, HSN), OrderStatusHistory (entity type, entity id, from, to, actor, reason, timestamp), OrderMessage (SubOrderId, SenderUserId, Body, CreatedAt) for simple buyer-seller/ops messaging.
- Implement the SubOrder state machine from Idea Master section 9.2 in the Domain layer (guarded transitions only through domain methods; illegal transitions throw). Parent Order status is derived from SubOrders. Unit-test every legal and illegal transition.
- Snapshot product title/price/address at order time; later catalogue edits must not change past orders.

TASK 3.5 - STOCK RESERVATION AND CHECKOUT
- Checkout endpoint POST /api/Checkout/place (requires Idempotency-Key header): re-validates cart, recomputes prices server-side (never trust client totals), checks serviceability and COD eligibility, creates Order+SubOrders+OrderItems, and reserves stock atomically in a single transaction using optimistic concurrency/row version or SQL-level conditional update so concurrent buyers cannot oversell. Retried requests with the same key return the same order.
- StockReservation entity with ExpiresAt; hosted BackgroundService StockReservationExpiryJob releases expired reservations (and cancels unpaid prepaid orders after a configurable window, e.g. 15 min).
- Inventory consumption rules: reserve at placement; convert to sale on confirmation; release on cancel/failed payment; record InventoryMovement for each.
- Write a concurrency test: N parallel checkouts for the last unit -> exactly one succeeds.

TASK 3.6 - PAYMENTS (PREPAID)
- Application interface IPaymentGateway: CreateOrder(amountPaise, receipt, notes) -> providerOrderId; VerifyPaymentSignature(...); FetchPayment(...); CreateRefund(...); VerifyWebhookSignature(...). Provide RazorpayGateway adapter (sandbox keys via config) AND FakePaymentGateway for tests/local dev.
- Entities: Payment (OrderId, Provider, ProviderOrderId, ProviderPaymentId, Method, AmountPaise, Status [Created, Authorized, Captured, Failed, Refunded, PartiallyRefunded], FailureReason, CreatedAt), PaymentAttempt, WebhookEvent (Provider, EventId unique, Type, PayloadHash, ReceivedAt, ProcessedAt, Status, Error).
- POST /api/Payments/initiate (returns provider order id + public key for the mobile SDK), POST /api/Payments/confirm (client-side confirmation: verify signature then mark "pending webhook confirmation" - do NOT treat as final), POST /api/Webhooks/payments (anonymous but signature-verified; stores WebhookEvent first, idempotent by EventId; on payment.captured -> mark Payment Captured and move Order/SubOrders PendingPayment -> Confirmed; on payment.failed -> failure handling; on refund events -> update Refund records).
- Reconciliation job (hosted service, daily + on-demand admin endpoint): compares our Payments with gateway fetch for orders in ambiguous states, fixes/flags mismatches.
- Tests: signature verification (valid/invalid/replayed), duplicate webhook delivery, out-of-order events, client confirm without webhook, amount mismatch rejection.

TASK 3.7 - COD
- COD eligibility service: pincode COD-enabled, order total <= configured limit, user risk score (new buyer limit lower; previous RTO/fake-order count increases restrictions; admin block list). Implement simple rules now, with an interface for more advanced scoring later.
- COD flow: order placed -> PendingConfirmation -> send confirmation OTP/message via IMessagingService -> POST /api/Orders/{id}/confirm-cod (OTP) -> Confirmed. Hosted job cancels unconfirmed COD orders after the configured window and releases stock. Add option to nudge a switch to prepaid (endpoint to convert pending COD order to prepaid payment).
- Track CodRemittance entity (SubOrderId, ExpectedAmount, Status [Pending, Collected, Remitted, Mismatch], RemittedAt, Reference) for Phase 4.

TASK 3.8 - INVOICES AND NOTIFICATIONS
- Generate a GST invoice PDF per SubOrder (seller details, GSTIN, buyer, HSN, tax split, invoice number sequence per seller per financial year, unique, gap-free as far as practical). Store in private storage; endpoints for buyer/seller/admin to download via signed URL. Keep a platform-fee invoice stub for Phase 4.
- Notification service (INotificationService) with templates and a NotificationLog: events -> order placed, payment success/failure, COD confirmation code, order accepted/rejected, cancelled. Channels: push (FCM through Expo, DeviceToken entity + registration endpoint), in-app list, SMS/WhatsApp via IMessagingService, email. Fake adapters in dev. Respect user notification preferences already in UserPreference.

TASK 3.9 - ORDER APIS
Buyer: GET /api/Orders (paged), GET /api/Orders/{id}, POST /api/Orders/{id}/cancel (allowed until Packed; reason required; triggers refund for prepaid), GET /api/Orders/{id}/invoice, POST /api/Orders/{subOrderId}/messages.
Seller (/api/SellerOrders, ownership enforced): list by status, detail, POST accept | reject (reason; auto-refund + stock release), POST mark-packed (Phase 4 adds label), SLA fields (accept-by, dispatch-by) and overdue flags; hosted job auto-cancels sub-orders not accepted by SLA.
Admin: GET /api/Admin/Orders with filters, order timeline, POST force-cancel, POST manual-refund (permission order.refund, audited).

TASK 3.10 - MOBILE
Buyer: cart screen (grouped by seller, qty steppers, price-change/out-of-stock banners, coupon entry), address list/add (pincode auto-fill city/state), checkout screen (address, payment method selector, price breakdown, COD availability message), payment via the gateway's React Native/Expo-compatible flow (use a WebView/redirect-based fallback if native SDK is not compatible with Expo managed workflow; document the choice), payment result handling (poll order status until webhook confirms), order success screen, orders list, order detail with timeline/messages/cancel/invoice.
Seller: new-orders inbox with accept/reject and SLA countdown, order detail, notification handling (push deep links).
Admin: orders list/detail, refund action.
Guest cart merge on login; persist last pincode.

ACCEPTANCE CRITERIA
1. Pricing service passes unit tests for GST splits, coupons, shipping, COD fee, rounding.
2. Multi-seller cart converts into one Order with one SubOrder per seller; totals match the cart; client-supplied totals are ignored.
3. Concurrency test passes: no oversell; idempotent checkout returns same order on retry.
4. Prepaid flow works end-to-end with the sandbox/fake gateway: order stays PendingPayment until a verified webhook arrives; duplicate/replayed/invalid webhooks are handled safely; abandoned payments auto-cancel and release stock.
5. COD flow works: eligibility rules, confirmation OTP, auto-cancel on timeout, converts to prepaid option.
6. Seller can accept/reject sub-orders; rejection refunds and releases stock; SLA auto-cancel runs.
7. GST invoice PDF generated and downloadable with correct tax split.
8. Notifications are logged and delivered through fake adapters; push token registration works.
9. All status changes recorded in history; admin audit entries for manual actions.
10. Mobile happy paths (prepaid, COD, cancel) demonstrated; all prior tests green plus new tests.
11. No secrets committed; sandbox keys documented in .env.example only.

Produce the report and STOP.

=== PHASE 3 END ===
```

---

# PHASE 4 — Fulfilment, Returns, Ledger/Settlements, Reviews and Support

**Outcome to demo:** an order is packed, shipped (tracked via the aggregator), delivered; a return is requested, picked up, and refunded; the seller sees earnings and a settlement is generated; the buyer posts a verified review; support can resolve issues.

```text
=== PHASE 4 START ===

PREREQUISITE
Phases 1-3 complete, tests green.

OBJECTIVE
Complete the order lifecycle after acceptance: shipping integration, tracking, NDR/RTO, returns/refunds, double-entry ledger, commission and settlements, payout abstraction, seller finance views, reviews/ratings, and support/dispute tooling.

TASK 4.1 - SHIPPING INTEGRATION (behind IShippingProvider)
- Interface methods: CheckServiceability, GetRates, CreateShipment (pickup address, delivery address, items, dimensions/weight, payment mode, COD amount), GenerateLabel, SchedulePickup, CancelShipment, Track, CreateReturnShipment. Implement ShiprocketLikeProvider skeleton (sandbox config) and FakeShippingProvider (deterministic AWBs and simulated tracking events driven by an admin/dev endpoint to advance states) for tests and demos.
- Entities: Shipment (SubOrderId, Provider, ProviderShipmentId, AwbNumber, CourierName, LabelUrl, PickupScheduledAt, Status, ExpectedDeliveryAt, CodAmountPaise, WeightGrams, DimensionsJson), ShipmentEvent (ShipmentId, Status, Location, Description, EventTime, RawPayloadHash), ReturnShipment fields via ReturnRequest.
- Seller flow: POST /api/SellerOrders/{id}/ready-to-ship (validates pickup address + weight/dimensions; creates shipment; returns label) -> status Packed; POST /api/SellerOrders/{id}/schedule-pickup; GET label PDF. Seller cannot mark shipped manually; Shipped is set by tracking events (admin override audited).
- Tracking: POST /api/Webhooks/shipping (signature/secret verified, idempotent via event hash) maps provider statuses to our states (PickedUp -> Shipped, InTransit, OutForDelivery, Delivered, NDR, RTO...). Also a fallback polling BackgroundService for shipments with no recent events.
- NDR handling: ShipmentEvent of type NDR creates an NdrCase (reason, attempts, action required: reattempt / change address / cancel); buyer gets notification with action; seller/admin can request re-attempt; after max attempts or buyer refusal -> RTOInitiated -> RTODelivered. Record RTO cost impact for analytics.
- Buyer tracking screen API: GET /api/Orders/{id}/tracking.
- Shipping charges: reconcile actual courier charge vs estimate in a ShipmentCharge record (for finance).
- Tests: status mapping table, duplicate events, out-of-order events, NDR -> RTO path.

TASK 4.2 - RETURNS AND REFUNDS
- ReturnRequest (SubOrderId, RequestedBy, Reason code, Description, PhotoUrls, Type [Return, Replacement, Refund-only], Status [Requested, Approved, Rejected, PickupScheduled, PickedUp, Received, QcPassed, QcFailed, Refunded, Closed], RejectionReason, RefundAmountPaise, RefundMethod, CreatedAt) and ReturnItem (OrderItemId, Quantity, Condition).
- Eligibility service: within category ReturnWindowDays from delivery, per-item rules from sector config (e.g. food: only damaged/wrong/expired), no duplicates beyond quantity purchased. Rules engine should be data-driven.
- Flow: buyer requests with reason + photos -> auto-approve for clear-cut reasons within policy or route to seller/admin review (configurable) -> reverse pickup via IShippingProvider.CreateReturnShipment -> received -> QC pass/fail by seller (with admin override and dispute path) -> refund.
- Refunds: Refund entity (PaymentId, SubOrderId, AmountPaise, Reason, Status, ProviderRefundId, Idempotency key). Prepaid -> IPaymentGateway.CreateRefund to original method; COD -> buyer refund preference (UPI id/bank token via provider payout API, or store credit wallet). Implement a simple StoreCredit ledger (WalletAccount, WalletEntry) as the default COD refund path in MVP.
- Cancellations before shipment also use the refund pipeline. Partial refunds supported. Ensure stock is restored only when the item is QC-passed and sellable.
- Tests: window logic, partial return, duplicate refund prevention, gateway failure retry, COD store-credit path.

TASK 4.3 - LEDGER, COMMISSION AND SETTLEMENT
- Double-entry ledger: LedgerAccount (types: BuyerPayments clearing, PlatformRevenue, SellerPayable:{sellerId}, GatewayFees, Refunds, CodReceivable, TaxPayable [GST/TCS/TDS placeholders], Payouts) and LedgerEntry (TransactionId, AccountId, DebitPaise, CreditPaise, RefType, RefId, Memo, CreatedAt). Every transaction must balance (sum debits = sum credits) - enforce in code and with tests. Entries are immutable; corrections are new entries.
- CommissionRule (Scope: Global/Category/Seller, CommissionBps, FixedFeePaise, MinFee, MaxFee, EffectiveFrom, EffectiveTo, Priority). Resolver picks the most specific active rule at SubOrder delivery time; snapshot the applied rule on the SubOrder.
- Event-driven postings: on Payment captured (prepaid) -> clearing/payable; on delivery -> recognise commission + fees; on refund -> reverse proportionally (commission reversal policy configurable); on COD remittance confirmation -> receivable settled; on RTO -> reverse sale; on adjustments -> manual entries by finance role with reason (audited).
- Settlement: hosted job + admin trigger. Eligible SubOrders = delivered AND past return window AND no open dispute/return. Settlement (SellerId, PeriodStart/End, GrossPaise, CommissionPaise, FeesPaise, TaxWithheld placeholders, RefundsAdjustmentPaise, NetPayablePaise, Status [Draft, Approved, Processing, Paid, Failed], ApprovedBy, PaidAt, PayoutReference) with SettlementItem lines linking to SubOrders. Settlement runs must be reproducible (idempotent) and never double-pay a SubOrder (unique constraint on SettlementItem.SubOrderId).
- Payouts: IPayoutProvider interface (CreatePayout using seller's provider fund-account token). Provide a ManualPayoutProvider that exports an approved batch as a CSV for bank upload and lets finance mark rows Paid/Failed, plus a real-adapter skeleton. Seller bank details are collected via the provider's secure flow or entered once and immediately tokenised; never persisted raw.
- Statements: GET /api/Settlements/mine, GET /api/Settlements/{id} with line items and downloadable statement PDF/CSV. Admin finance dashboard endpoints: GMV, net revenue, receivables (COD), payables, pending settlements, refunds, with date filters. Export CSV for accountants (include GST/TCS/TDS fields as placeholders to be confirmed with a CA).
- Platform fee invoice per settlement (stub acceptable, with TODO to confirm legal format).
- Daily integrity job: verifies ledger balances, no negative payables without reason, payments vs ledger totals; raises alerts/log errors on mismatch.
- Tests: balanced transactions, commission rule precedence, refund reversals, settlement eligibility and idempotency, no double payment, rounding.

TASK 4.4 - REVIEWS AND RATINGS
- Review (ProductId, SubOrderItemId unique per buyer-item, BuyerId, Rating 1-5, Title, Body, IsVerifiedPurchase=true only, Status [Pending, Published, Rejected, Removed], HelpfulCount, SellerReply, CreatedAt) and ReviewMedia (photos; use media pipeline). SellerRating per SubOrder (packaging, accuracy, speed) aggregated on SellerProfile.
- Eligibility: only after delivery; one review per purchased item; edit window limited; auto-publish with automated profanity/spam filter, flag for moderation by rules or reports. Admin moderation queue (reuse Report system).
- Aggregates: update Product.AverageRating/RatingCount and Seller rating transactionally or via an async recompute job. Show rating histograms. Helpful votes (unique per user per review).
- Endpoints: POST /api/Reviews, GET /api/Catalog/products/{slug}/reviews (paged, sort by helpful/recent), POST /api/Reviews/{id}/helpful, seller reply endpoint, report review.
- Tests: eligibility, duplicate prevention, aggregates.

TASK 4.5 - SUPPORT AND DISPUTES
- SupportTicket (CreatedBy, SubOrderId nullable, Category, Subject, Status [Open, WaitingOnCustomer, WaitingOnSeller, Resolved, Closed], Priority, AssignedTo, SLA timestamps) and SupportMessage. Buyers/sellers create tickets from order screens; support agents (role SupportAgent) work a queue with templates/canned replies; escalate to Ops; link to refunds/returns actions with audit.
- Dispute resolution for return QC conflicts: decision recorded with reason; ledger and refund consequences executed via existing services only.
- Order-scoped messaging (OrderMessage from Phase 3) visible to support agents.

TASK 4.6 - MOBILE UI
Buyer: tracking timeline with courier/AWB link, NDR action screen, cancel flow, return request wizard (reason, photos, refund method), return status screen, write-review flow (rating, text, photos), my reviews, support ticket create/list/chat, wallet/store-credit balance.
Seller: ready-to-ship screen (weight/dimensions prefilled from variants), label view/share, pickup schedule, returns inbox with QC actions (approve/reject with photos), earnings screen (pending/settled), settlement list/detail, ratings/reviews with replies.
Admin/Ops/Support: shipment monitor (stuck, NDR queue), returns/disputes queue, finance dashboard (GMV, receivables, payables), settlement review/approve/mark-paid, commission rules management, ticket queue.

ACCEPTANCE CRITERIA
1. Seller can mark ready to ship, get a label, and shipping events (from the fake provider/dev simulator) advance the order to Delivered; duplicate or out-of-order events are safe.
2. NDR -> reattempt and NDR -> RTO paths work and are reflected in order status and notifications; RTO triggers correct stock and ledger handling.
3. Return flow works from request to refund, with eligibility rules by category; prepaid refunds hit the gateway abstraction; COD refunds go to store credit; no duplicate refunds possible.
4. Ledger entries are balanced for every flow (payment, delivery, refund, RTO, COD remittance, settlement, payout); integrity job passes on a full demo dataset.
5. Settlement run generates correct net payables after the return window; re-running creates no duplicates; manual payout CSV export/import works.
6. Seller can view earnings and statements; admin finance dashboard numbers reconcile with the ledger.
7. Verified-purchase reviews work with aggregates and moderation; seller replies visible.
8. Support tickets and disputes work end-to-end with audit logs.
9. All new endpoints have authorization tests (buyer/seller/admin/support); prior tests still pass; new unit and integration tests added.
10. Docs updated: money-flow diagram (docs/marketplace/money-flows.md), shipping status mapping table, returns policy rules, settlement runbook.

Produce the report and STOP.

=== PHASE 4 END ===
```

---

# PHASE 5 — Trust, Growth, Localisation, Hardening and Launch Readiness

**Outcome to demo:** a launch-ready pilot: verified-seller programme, pet-profile personalisation, reorder/subscribe, Hindi UI, analytics dashboards, security-reviewed and load-tested system, end-to-end test suite, store-ready app, and an operations runbook.

```text
=== PHASE 5 START ===

PREREQUISITE
Phases 1-4 complete, tests green, and I have tested the main flows on a real phone.

OBJECTIVE
Turn the working marketplace into a launchable pilot: strengthen trust, add retention features, localise, add analytics, harden security/performance, automate end-to-end tests, and prepare deployment, compliance surfaces and operations documentation.

TASK 5.1 - TRUST AND SAFETY
- Seller trust tiers: Standard, Verified (KYC approved + minimum performance), Trusted (auto-approve listings). Rules computed from metrics (dispatch SLA, cancellation rate, return/complaint rate, rating); admin override. Show badges on product cards, PDP and storefront. Auto-flag sellers below thresholds and notify; allow temporary listing suspension.
- "Genuine product" programme: optional brand-authorisation/invoice upload per brand (BrandAuthorization entity, admin verification) and a Genuine badge for verified brand-seller pairs. Counterfeit report flow using the Report system with higher severity and fast-track moderation.
- Fraud controls: velocity limits on orders/COD per device/phone/address, blocklist (phones, devices, pincodes), suspicious-order review queue for admin (rules-based; extensible). Log decisions.
- Review integrity: detect duplicate/spammy reviews, rate-limit reviews, hide reviews from sellers' own accounts.
- Compliance surfaces in the app and web pages: Terms, Privacy Policy, Seller Agreement, Refund/Return Policy, Prohibited Items, Grievance Officer details, seller details on product page, country of origin and legal-metrology fields visible, with admin-editable static pages (CmsPage entity). Content placeholders marked clearly for lawyer review.
- Data rights: user data export and account deletion/anonymisation flow (retain legally required order/invoice records in anonymised/minimised form), consent records, notification preferences. Document what is retained and why.

TASK 5.2 - RETENTION AND GROWTH FEATURES
- Wishlist (add/remove, move to cart, price-drop and back-in-stock notifications).
- PetProfile (UserId, Name, PetType, Breed, BirthDate/AgeBand, Size/Weight, DietaryNeeds, Photo) - multiple pets per user. Use it to prefill filters, show "For <pet name>" shelves on Home, and warn on obvious mismatch (e.g. puppy food for adult large breed) as a soft tip, not a block. Keep it generic via sector config so non-pet sectors can disable or replace it (e.g. 'My Vehicles' for auto parts later).
- Reorder: one-tap reorder from past orders (checks stock/price changes). 'Buy again' row on Home.
- Subscribe-and-save: Subscription (BuyerId, VariantId, Quantity, IntervalDays, NextRunAt, AddressId, PaymentMethod [Prepaid via saved mandate if gateway supports, otherwise COD/pay-link], Status [Active, Paused, Cancelled], DiscountBps). Scheduler creates a pending order (or sends a pay-link/confirmation notification) shortly before NextRunAt; skip/pause/cancel from app. Start with a reminder-plus-one-tap-confirm model if recurring mandates are not feasible; record the decision.
- Refill reminders based on pack size and pet profile (simple rules).
- Referral: ReferralCode per user, reward credits (store credit) after the referred user's first delivered order; abuse limits; admin visibility.
- Abandoned-cart notification job (rate-limited, respects preferences).
- Rule-based recommendations: related products (same category/brand), 'frequently bought together' computed nightly from order data, trending in your city. No ML needed yet; keep an IRecommendationService interface.
- Seller growth tools: seller coupons, simple promotion flags (deal of the day set by admin), sales analytics screen (orders, GMV, top products, conversion basics).

TASK 5.3 - LOCALISATION AND UX POLISH
- i18n across the mobile app (use a standard library such as i18next/expo-localization): English + Hindi complete for buyer flows and seller essentials; language switcher in Account; server-provided translations for categories/attributes (Name JSON already added in Phase 1); date/number/currency formatting (INR, lakh/crore separators); right fonts for Devanagari.
- Hinglish search synonyms extended with a data file and admin-editable list.
- Low-bandwidth mode: smaller images, reduced prefetch, offline-friendly error states, retry with backoff, cached last-seen catalogue.
- Accessibility basics: touch target sizes, contrast, screen-reader labels on key actions.
- Empty states, onboarding hints, consistent error messages; skeleton loaders everywhere.

TASK 5.4 - ANALYTICS AND ADMIN DASHBOARDS
- AnalyticsEvent (UserId nullable, AnonymousId, Name, PropertiesJson, SessionId, DeviceInfo, Timestamp) with a batched client SDK wrapper in the mobile app. Track at least: app_open, search, product_view, add_to_cart, checkout_start, payment_success/failed, order_placed, cod_confirmed, return_requested, review_submitted, subscription_created, referral_signup.
- Nightly aggregation job into daily summary tables (DailyMetric): GMV, orders, AOV, new buyers, repeat rate, conversion funnel, RTO %, cancellation %, dispatch SLA %, refund %, support tickets per 100 orders, seller activation, take rate/contribution estimate.
- Admin dashboard screens/endpoints for these KPIs (see Idea Master section 14), with date range and city filters, CSV export.
- Add a KPI definitions doc docs/marketplace/kpis.md that matches the dashboard exactly.

TASK 5.5 - SECURITY HARDENING
- Run a structured review against OWASP API Top 10: broken object-level authorization on every new endpoint (write an automated test matrix: buyer/seller/admin/support cannot access each other's resources), mass assignment, excessive data exposure (DTOs only), rate limits (auth, OTP, checkout, search, coupon apply, review post), file-upload validation (type, size, content sniffing), SSRF risks in link/media fetchers, security headers, CORS allow-list, HTTPS-only/HSTS settings for production, secure cookie/token handling, refresh-token rotation tests.
- Secrets: confirm none in repo history/config (use a secret scan tool if available); document required environment variables; separate dev/stage/prod configs.
- PII: ensure PAN/GSTIN/phone masking in logs; Serilog destructuring policies; encrypt sensitive columns where applicable; retention policy documented.
- Dependency audit (dotnet list package --vulnerable, npm audit, pip audit); fix high/critical issues or document exceptions.
- Webhook endpoints: IP allow-list option, signature enforcement, replay windows, payload size limits.
- Admin actions: require re-authentication or step-up for payouts/settlement approval; add audit review screen.

TASK 5.6 - PERFORMANCE AND RELIABILITY
- Database: review query plans for catalogue/search/order lists; add missing indexes; avoid N+1; add pagination limits; connection pool settings; migrations tested on PostgreSQL (not just SQLite).
- Caching: introduce an ICacheService (in-memory by default, Redis adapter optional) for home/category/facet data and feature flags with proper invalidation; do not cache personalised or sensitive data.
- Load test: scripts (k6 or similar) for browse/search/product/cart/checkout; target p95 < 500 ms for catalogue endpoints at an agreed concurrency (start with 200 concurrent users) on a staging-sized setup; report results and bottlenecks. Verify no oversell and no duplicate payments under load.
- Background jobs: make all hosted services idempotent, with distributed locks (DB-based or Redis) so multiple instances don't double-run settlement, reconciliation, reservation expiry, subscription creation.
- Resilience: timeouts, retries with backoff and circuit breakers on gateway/shipping/messaging adapters; outbox pattern (or equivalent) for notifications and external calls so a failure doesn't lose events; dead-letter handling for RabbitMQ tasks.
- Observability: OpenTelemetry traces/metrics for checkout, payment, shipping, settlement; structured logs with correlation IDs; health checks for DB, RabbitMQ, provider reachability; alert rules documented (payment webhook failures, ledger imbalance, stuck orders, queue backlog).
- Backups/restore: scripts and documented restore test for the database and private document storage.

TASK 5.7 - TEST AUTOMATION AND QUALITY GATES
- Extend the existing Playwright E2E suite (or add Detox/Maestro if mobile-native E2E is needed) to cover: buyer register -> search -> add to cart -> prepaid checkout (fake gateway) -> order tracking; COD order with confirmation; seller onboarding -> admin approval -> product listing -> moderation -> order acceptance -> ready-to-ship; return -> refund; settlement visible to seller.
- Contract tests for provider adapters using recorded fixtures.
- CI pipeline updates (.gitlab-ci.yml): build, unit/integration tests, lint/type-check, security scans, migration check against PostgreSQL service, E2E on staging; fail the pipeline on test/scan failures. Do not change the production deploy stage behaviour without confirmation; add a manual approval gate for production.
- Coverage report for Domain/Application layers; set a sensible threshold and document it.

TASK 5.8 - DEPLOYMENT AND LAUNCH READINESS
- Environments: dev/staging/prod configuration matrix, migration/seed procedure (including sector seed), feature-flag defaults for launch, rollback procedure. Keep compatibility with the current Windows IIS deployment, and document an optional containerised path (Dockerfiles/compose) for future moves; confirm hosting decision with me before changing infrastructure.
- Mobile release prep: app name/icons/splash placeholders, EAS build profiles (internal test, production), environment-specific API base URLs, versioning, Android signing instructions, Play Store checklist (privacy policy URL, data-safety answers, account deletion path, screenshots list), crash reporting integration (e.g. Sentry) with PII scrubbing, over-the-air update policy.
- Operations runbook docs/marketplace/runbook.md: daily checks (payments reconciliation, stuck orders, settlements), incident playbooks (payment gateway outage, courier outage, webhook backlog, ledger mismatch), seller onboarding SOP, refund/dispute SOP, how to change commission/COD limits/feature flags, how to add a new sector (step-by-step using the sector config), how to onboard a new city.
- Launch checklist docs/marketplace/launch-checklist.md covering: legal pages reviewed by lawyer, CA sign-off on tax handling, gateway live-mode checklist (KYC complete, webhooks configured, live keys in secret store only), courier live-mode setup, support staffing/SLAs, seed sellers loaded, monitoring alerts live, backup restore tested, pilot success gates from Idea Master 13.5, rollback plan.
- Sector-retarget guide: prove the config-driven design by adding a second sample sector file (e.g. two-wheeler parts with vehicle make/model/year attributes) in a test fixture, seed it into a test database, and verify categories/attributes/filters work without code changes. If code changes were needed, refactor to remove the sector-specific assumption and list what you changed.
- ONDC readiness spike (research doc only, no integration): summarise what adding a seller-side adapter would require, mapping our catalogue/order/fulfilment states to ONDC protocol concepts, with effort estimate and risks.

ACCEPTANCE CRITERIA
1. Trust tiers/badges, brand authorisation, fraud rules, and legal/CMS pages work and are visible in the app; account export/deletion flow works.
2. Wishlist, pet profile personalisation, reorder, subscriptions (as decided), referrals and abandoned-cart notifications work with tests.
3. English and Hindi are complete for core buyer/seller flows; Devanagari renders correctly; low-bandwidth mode demonstrated.
4. Analytics events flow into DailyMetric; dashboards match kpis.md definitions; CSV exports work.
5. Security review report with all high/critical findings fixed; authorization test matrix passes; dependency audit clean or exceptions documented.
6. Load-test report: catalogue endpoints meet p95 < 500 ms at the agreed concurrency; no oversell/double payment under load; background jobs safe with multiple instances.
7. Full E2E suite passes in CI; CI includes build, tests, scans, PostgreSQL migration check, and a manual production approval gate.
8. Backup/restore tested; runbook, launch checklist, sector-retarget guide and ONDC spike documents delivered.
9. A second sector seeds and works through configuration alone (test fixture), or any needed refactor is done and listed.
10. The Idea Master and DECISIONS.md reflect the final state; remaining risks and open questions are listed in the report.

Produce the final report, including a go/no-go recommendation for pilot launch with the top 10 residual risks, and STOP.

=== PHASE 5 END ===
```

---

# APPENDIX — Helper prompts

## H1. Resume after the agent stops mid-phase
```text
Continue Phase N exactly where you stopped. First list what is already done (check git status/log and docs/marketplace/phase-N-plan.md), what remains, then continue. Do not restart or redo completed work. Run the tests before and after.
```

## H2. Ask for a self-review before accepting a phase
```text
Before I accept Phase N, do a critical self-review: (1) list every acceptance criterion and show evidence (command output, test names, screenshots/steps); (2) re-read your code for authorization gaps, race conditions, missing idempotency, money rounding errors, and logging of sensitive data; (3) list anything you simulated or faked that must be replaced before launch; (4) list tests you did NOT write and why. Fix any issues you find, then re-report.
```

## H3. Fix a specific bug without side effects
```text
Bug: <describe>. Steps to reproduce: <steps>. Expected: <x>. Actual: <y>. Find the root cause (explain it), add a failing test that reproduces it, fix it with the smallest safe change, run the full test suite, and note any related places with the same flaw. Do not refactor unrelated code.
```

## H4. Documentation sync
```text
Sync documentation with the code as it exists now: update docs/marketplace/DECISIONS.md, the API notes, and any sections of SIGMA_ARCHITECTURE_AND_SYSTEM_MANUAL.md (or ADDENDUM.md) that changed. List every doc change you made. If a product decision changed, propose the exact edit to MARKETPLACE_IDEA_MASTER.md and wait for my approval.
```

## H5. Change the launch sector (after Phase 1)
```text
Change the sector from pet care to <sector>. Create a new sector config file following Appendix A of the Idea Master (categories, attributes, return windows, prohibited items, COD limits, policies). Seed it, run all tests, and report any code that assumed pet-care specifics. Refactor such code into configuration. Do not delete the pet-care config.
```

## H6. Keep the agent honest
```text
For this task: never claim a test passed unless you ran it and saw it pass; never mark an acceptance criterion PASS without evidence; clearly label anything mocked, simulated, or untested; if you could not run something (missing credentials, environment limits), say so explicitly instead of assuming it works.
```

---
*End of prompt pack. Keep this file in the repo so the whole team uses the same instructions.*
