# Phase 1 Plan — Foundation, Roles, Seller Onboarding, Marketplace Shell

> **Status:** Draft — pending your review  
> **Phase:** 1 (Audit, Foundation, Roles, Seller Onboarding, Marketplace Shell)  
> **Branch:** `feature/marketplace` (to be created)

## 1. Goals (from Phase 1 prompt)

1. Repo audit (done → `docs/marketplace/phase-1-audit.md`).
2. Feature flags (backend entity + service + endpoints; mobile `useFeature`/`<FeatureGate>`).
3. Accounts/roles/permissions: `Seller` account type, roles (Buyer, Seller, SellerStaff, SupportAgent, Ops, Administrator), permission matrix, phone OTP auth behind `IMessagingService` (fake adapter in dev).
4. Sector configuration: `Sector`, `Category` (tree), `AttributeDefinition`, `Brand`; seed loader reads pet-care JSON; public endpoints for sectors/categories/attributes; admin CRUD.
5. Seller onboarding + KYC: `SellerProfile`, `SellerPickupAddress`, `SellerKycDocument`, `SellerStatusHistory`; `/api/Sellers` endpoint group; admin approval/reject/suspend; state history; PAN/GSTIN masked.
6. Mobile marketplace shell + onboarding (bottom tabs: Home, Categories, Cart, Orders, Account; seller tab for sellers; phone OTP login; seller KYC wizard; categories screen; admin seller approvals).
7. Tests, docs, seed.

## 2. Tasks and Files to Touch

### Task 1.1 — Repo audit and baseline ✅ (done, `docs/marketplace/phase-1-audit.md`)
- Build backend: PASS (0 errors, 222 pre-existing warnings)
- Existing tests baseline captured (see audit)
- Mobile: type-check not yet run (will verify in this phase)

### Task 1.2 — Feature Flags

**Backend (new files):**
- `src/Panacee.Sigma.Domain/Entities/FeatureFlag.cs`
- `src/Panacee.Sigma.Domain/Enums/FeatureFlagAudience.cs` (All/Admin/Beta)
- `src/Panacee.Sigma.Application/FeatureFlags/Commands/SetFeatureFlagCommand.cs` + handler + validator
- `src/Panacee.Sigma.Application/FeatureFlags/Queries/GetFeatureFlagsQuery.cs` + handler
- `src/Panacee.Sigma.Application/Common/Interfaces/IFeatureFlagService.cs`
- `src/Panacee.Sigma.Infrastructure/Services/FeatureFlags/FeatureFlagService.cs` (IMemoryCache-backed)
- `src/Panacee.Sigma.Web/Endpoints/FeatureFlags.cs` (GET public, PUT admin)
- `src/Panacee.Sigma.Web/Endpoints/<existing social endpoints>` — add feature-flag guards (404/403 when disabled)
- Migration: `20261213000000_Marketplace_Phase1_FeatureFlags.cs`
- Seed defaults: `social_feed=false`, `reels=false`, `stories=false`, `connections=false`, `learning=false`, `xmpp_chat=false`, `marketplace=true`, `cod=true`, `seller_onboarding=true`, `hindi_ui=true`

**Mobile (new files):**
- `sigma-platform/services/FeatureFlagService.ts` (fetch at startup, cache + fallback)
- `sigma-platform/hooks/useFeature.ts`
- `sigma-platform/components/FeatureGate.tsx`
- Update `navigation/index.tsx`, `MainTabs.tsx` to gate social tabs

### Task 1.3 — Accounts, Roles, Permissions

**Backend:**
- `src/Panacee.Sigma.Domain/Enums/AccountType.cs` — add `Seller = 4`
- `src/Panacee.Sigma.Domain/Constants/Roles.cs` — add `Buyer`, `Seller`, `SellerStaff`, `SupportAgent`, `Ops`
- `src/Panacee.Sigma.Domain/Constants/Policies.cs` — add marketplace policies
- `ApplicationDbContext` — add `PhoneNumber` handling on `ApplicationUser` (via Identity `PhoneNumber` column) or a `BuyerProfile` table
- `Application/Accounts/` commands/queries: register-by-phone, send-phone-otp, verify-phone-otp, buyer profile update
- `Application/Common/Interfaces/IMessagingService.cs` + fake adapter (`FakeMessagingService` — logs OTP) + real adapter skeleton (`SmsMessagingService`)
- Rate limit: reuse `auth-otp` for phone OTP endpoints
- Seed roles idempotently; seed permission matrix entries: `seller.approve`, `seller.suspend`, `product.moderate`, `order.view_all`, `order.refund`, `settlement.run`, `settlement.approve`, `sector.configure`, `featureflag.manage`
- Migration: `20261213000001_Marketplace_Phase1_AccountsRoles.cs`

### Task 1.4 — Sector Configuration

**Backend (new files):**
- `Domain/Entities/Sector.cs`, `Category.cs`, `AttributeDefinition.cs`, `Brand.cs`
- `Enums/AttributeDataType.cs`, `Enums/SectorCode.cs` (or string slug)
- `Application/Sectors/`, `Application/Categories/`, `Application/Brands/` CQRS + validators
- `Infrastructure/Data/Configurations/` for each entity
- `Infrastructure/SeedData/sectors/pet-care.json`
- Seed loader in `ApplicationDbContextInitialiser.SeedAsync()` — upsert by slug
- `Web/Endpoints/Sectors.cs`, `Web/Endpoints/Categories.cs`, `Web/Endpoints/Brands.cs`
- Migration: `20261213000002_Marketplace_Phase1_SectorConfig.cs`
- Tests: seed upsert idempotency, category tree building

### Task 1.5 — Seller Onboarding and KYC

**Backend (new files):**
- `Domain/Entities/SellerProfile.cs`, `SellerPickupAddress.cs`, `SellerKycDocument.cs`, `SellerStatusHistory.cs`
- `Enums/KycStatus.cs`, `Enums/BusinessType.cs`, `Enums/KycDocumentType.cs`
- `Application/Sellers/` CQRS: apply, me, submit, pickup-addresses, upload-document, admin approve/reject/suspend/reinstate
- `Web/Endpoints/Sellers.cs`, `Web/Endpoints/Admin/Sellers.cs`
- S3 private bucket prefix + presigned URL for KYC docs (use existing `IAwsMediaService`)
- Data Protection for PAN/GSTIN masking (or store masked + token)
- Validation: GSTIN 15-char pattern, PAN pattern, pincode 6 digits, Indian phone
- `ISellerAuthorizationPolicy` / `IsApprovedSeller` policy
- Notifications via `IMessagingService`/`IEmailSender` (fake in dev)
- Migration: `20261213000003_Marketplace_Phase1_SellerOnboarding.cs`
- Tests: ownership rules, state transitions, public visibility, sensitive-field masking

### Task 1.6 — Mobile Marketplace Shell + Onboarding

**New files/screens:**
- `sigma-platform/features/marketplace/` — Home (placeholder), Categories, Cart (placeholder), Orders (placeholder), Account
- `sigma-platform/features/seller/` — dashboard placeholder
- `sigma-platform/features/auth/` — add phone OTP login, role selection (buy/sell), seller KYC wizard
- `sigma-platform/navigation/` — new `MarketplaceTabs`, update `RootNavigator`
- `sigma-platform/services/` — `SellerService.ts`, `CatalogService.ts` (categories)
- i18n layer: `sigma-platform/locales/en.json`, `hi.json` (placeholder strings)
- Admin: seller approvals list/detail, document viewer, feature-flags screen, category/attribute management

### Task 1.7 — Tests, Docs, Seed

- Unit tests: domain (SellerProfile state transitions, KYC validation), application (ownership, feature flag service)
- Integration tests: endpoints (seller apply/submit, admin approve, sectors/categories)
- Seed: 1 admin, 1 support agent, 2 buyers, 3 sellers (Approved/Submitted/Rejected), pet-care categories/attributes
- `docs/marketplace/README.md`, `docs/marketplace/DECISIONS.md`, update `phase-1-audit.md`

## 3. Data Model Changes (Phase 1)

New tables: `FeatureFlags`, `SellerProfiles`, `SellerPickupAddresses`, `SellerKycDocuments`, `SellerStatusHistories`, `Sectors`, `Categories`, `AttributeDefinitions`, `Brands`, `RolePermissions` (seed rows), plus `AspNetUsers` gains `PhoneNumber` usage.

Modified: `AccountType` enum (add `Seller`), `ReportTargetType` (add Product/Seller/Order/Review — for later phases, add now for completeness), `Roles`/`Policies` constants.

## 4. Endpoints (Phase 1)

| Endpoint | Method | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `/api/FeatureFlags` | GET | Anonymous | Client bootstrap flags |
| `/api/Admin/FeatureFlags/{key}` | PUT | Admin + `featureflag.manage` | Toggle a flag (audited) |
| `/api/Auth/send-phone-otp` | POST | Anonymous + rate limit | Send phone OTP |
| `/api/Auth/verify-phone-otp` | POST | Anonymous + rate limit | Verify phone OTP (register/login) |
| `/api/Sellers/apply` | POST | Authenticated | Create Draft/Submitted seller profile |
| `/api/Sellers/me` | GET/PATCH | Authenticated (seller) | My seller profile |
| `/api/Sellers/me/submit` | POST | Authenticated (seller) | Submit for review |
| `/api/Sellers/me/pickup-addresses` | POST | Authenticated (seller) | Add pickup address |
| `/api/Sellers/{slug}` | GET | Anonymous | Public seller profile (Approved only) |
| `/api/Admin/Sellers` | GET | Admin + `seller.approve` | Seller queue |
| `/api/Admin/Sellers/{id}` | GET | Admin | Seller detail |
| `/api/Admin/Sellers/{id}/approve\|reject\|suspend\|reinstate` | POST | Admin + policy | Change KYC status (audited) |
| `/api/Sectors/active` | GET | Anonymous | Active sector |
| `/api/Categories/tree` | GET | Anonymous | Category tree |
| `/api/Categories/{slug}/attributes` | GET | Anonymous | Attribute definitions |
| `/api/Admin/Categories` | CRUD | Admin + `sector.configure` | Category admin |
| `/api/Admin/Attributes` | CRUD | Admin + `sector.configure` | Attribute admin |
| `/api/Admin/Brands` | CRUD | Admin + `sector.configure` | Brand admin |

## 5. Risks and Assumptions

| Risk | Mitigation |
| :--- | :--- |
| PostgreSQL not wired; migrations must work for SQLite (dev) and PostgreSQL (prod) | Avoid provider-specific SQL; guard index creation; test migrations on SQLite |
| PAN/GSTIN encryption at rest | Use ASP.NET Data Protection where feasible; otherwise mask and never log |
| Phone OTP fake adapter prints OTP to log | Clearly marked as dev-only; real adapter skeleton uses config |
| Existing social endpoints must not break when flags ON | Guard with feature flags, return 404/403 — do not delete code |
| Pre-existing test failures (1 Application.UnitTests, 2 Web.AcceptanceTests) | Must not increase failure count |

## 6. Acceptance Criteria (Phase 1)

1. Backend builds; all pre-existing tests pass (no new failures); new tests pass.
2. Social flags OFF → mobile shows only marketplace navigation; flags ON → legacy features still work.
3. New user registers by phone OTP (fake adapter) and chooses buyer or seller.
4. Seller completes registration wizard, uploads documents, submits; admin reviews and approves/rejects with reason; seller sees status update.
5. Non-approved sellers cannot call seller-only endpoints; sellers cannot see other sellers' data.
6. Pet-care sector seeded idempotently from data file; category tree + attributes endpoints correct; running seed twice = no duplicates.
7. Sensitive seller fields masked/encrypted; absent from logs and public responses.
8. `DECISIONS.md`, `phase-1-audit.md`, `phase-1-plan.md`, `README.md` exist and are accurate.

## 7. Suggested Next-Phase Prerequisites

- Sector config stable (pet-care categories/attributes finalized)
- Seller approval flow end-to-end working
- Feature flag infrastructure in place (will be used in Phase 2 to gate catalogue)

---

## Confirmation

I have read PART A and PHASE 1 of the prompt pack. I have audited the repo and verified the discrepancies between the manual and the code (chiefly: no commerce entities exist; PostgreSQL is not wired; no feature flags; no phone OTP). I am ready to proceed with Phase 1 implementation unless you have blocking questions or want me to adjust the plan.
