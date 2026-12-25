# Marketplace Decisions Log (Phase 1+)

> All architectural and product decisions made during the SIGMA → Marketplace conversion are recorded here with reasons. Updated at the end of every phase.

## Phase 1 Decisions

| # | Decision | Reason |
| :--- | :--- | :--- |
| D1 | **Launch sector = Pet care**, configured via data file (`src/Panacee.Sigma.Infrastructure/SeedData/sectors/pet-care.json`), not hard-coded. | Matches Idea Master assumption #1 and makes sector swappable by config (Phase 5 sector-retarget requirement). |
| D2 | **Dev database = SQLite; prod = PostgreSQL.** Migrations written provider-agnostic; no provider-specific SQL unless guarded. | Keeps local dev simple (no Docker/Postgres required) while satisfying prod requirement. |
| D3 | **Money = integer paise (`long`) everywhere.** A `Money` value object / helper is introduced in Domain; no floating point for money. | Hard rule #4 (Idea Master / Phase prompt). |
| D4 | **PAN/GSTIN masked at rest.** Stored masked where possible; never logged. ASP.NET Data Protection used where feasible. | Hard rule #5 (never store raw sensitive IDs in plaintext / never log). |
| D5 | **Phone OTP as primary login/registration.** Existing email auth kept working. Fake `IMessagingService` prints OTP to log in dev; real adapter skeleton reads from config. | Phase 1 requirement; supports Tier-2/3 buyers who prefer phone. |
| D6 | **Social features hidden behind feature flags, not deleted.** Backend `FeatureFlag` entity + service; client `useFeature`/`<FeatureGate>`. Default: all social OFF, marketplace ON. | Hard rule #1 (additive only, do not delete existing code). |
| D7 | **Roles: Buyer (default for new users), Seller, SellerStaff, SupportAgent, Ops, Administrator.** `AccountType.Seller` added. Existing `SigmaGeneral/Gold/Enterprise` kept for backward compat but not assigned to marketplace users. | Phase 1 requirement; additive to existing roles. |
| D8 | **`IMessagingService` + `IEmailSender` fake adapters in dev.** OTP/notification content written to logs. Real adapters are skeletons reading sandbox credentials from config/env. | Hard rule #6 (providers behind interfaces, fake adapter for tests/dev). |
| D9 | **KYC documents stored in private S3 prefix; access via short-lived presigned URLs.** Never returned as direct public URLs. | Hard rule #5 (private documents). |
| D10 | **Feature-flagged social endpoints return 404/403 with clear envelope message when disabled; code retained.** | Hard rule #1 (do not delete endpoints). |
| D11 | **Migrations named `YYYYMMDDHHMMSS_Marketplace_Phase1_<Topic>`.** | Hard rule #3. |
| D12 | **Seller KYC state machine:** Draft → Submitted → UnderReview → Approved/Rejected/Suspended. Invalid transitions rejected; `SellerStatusHistory` audits every change. | Phase 1 requirement + hard rule #8 (history/audit on state changes). |

## Pending Decisions (to be resolved in later phases)

- Payment gateway vendor (Razorpay-class vs other) — Phase 3.
- Shipping aggregator vendor (Shiprocket-class vs other) — Phase 4.
- Mobile payment SDK vs WebView fallback for Expo managed workflow — Phase 3.
- Whether to keep Windows IIS deployment or move to containers — Phase 5 (confirm with product before changing infra).
