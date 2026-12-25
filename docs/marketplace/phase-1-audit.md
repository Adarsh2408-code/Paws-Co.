# Phase 1 Audit — Repo Baseline

> **Status:** Baseline established for Phase 1.  
> **Date:** 13 Dec 2026  
> **Repository:** `D:\sigma-main` (branch `main`, clean working tree)

## 1. Projects / Folders and What They Do

| Path | Purpose |
| :--- | :--- |
| `src/Panacee.Sigma.Domain` | Clean domain layer: entities, enums, constants (Roles, Policies), value objects, base entity/auditable base. Zero external deps. |
| `src/Panacee.Sigma.Application` | MediatR CQRS layer with 5 pipeline behaviours (logging, unhandled exception, authorization, validation, performance). Feature folders per domain (CompanyDetails, Auth, OTP, Posts, Reports, etc.). AutoMapper + FluentValidation registered. |
| `src/Panacee.Sigma.Infrastructure` | EF Core `ApplicationDbContext` (IdentityDbContext<ApplicationUser>), entity configurations (`Data/Configurations`), migrations, identity service, S3/ImageKit media, RabbitMQ publisher/consumer, Ejabberd chat client. |
| `src/Panacee.Sigma.Web` | ASP.NET Core 10 Minimal API host. `EndpointGroupBase` route groups (28 groups). Standard envelope `{ succeeded, data, message, errors }`. Rate limiters: `auth-credentials` (30/min), `auth-otp` (20/min), `auth-recovery` (10/min). Scalar docs, Serilog, health checks. |
| `src/Panacee.Sigma.AppHost` | .NET Aspire distributed app host (PostgreSQL/SQL Server container orchestration). |
| `src/Panacee.Sigma.ServiceDefaults` | Aspire resilience, OpenTelemetry, health checks. |
| `src/Panacee.Sigma.MobileApp` | Boilerplate React 19 + Vite web app (deprioritized). |
| `sigma-platform/` | React Native / Expo SDK 54 mobile app. Navigation: `RootNavigator`, `AuthStack`, `MainTabs`, `AdminStack`, `ModeratorStack`. Feature modules: auth, feed, create, discover, engagement, learning, moderator, profile, reels, social, shared. TanStack Query, AsyncStorage/SecureStore, WatermelonDB (chat). |
| `pythonWorker/` | Python FastAPI media worker (FFmpeg, PyVips) fed by RabbitMQ queues; S3/ImageKit storage. |
| `tests/` | `Domain.UnitTests` (6 pass), `Application.UnitTests` (12 pass, 1 pre-existing AutoMapper mapping failure), `Application.FunctionalTests` (6 pass), `Infrastructure.IntegrationTests` (0 tests, empty), `Web.AcceptanceTests` (2 pre-existing login failures). |
| `playWright/` | Playwright E2E suite (auth, feed screen). |
| `infra/` | Azure Bicep IaC. |
| `.gitlab-ci.yml` | CI/CD to Windows IIS. |
| `docs/` | Does not exist yet — will be created for marketplace docs. |

## 2. Manual Claims vs Code — Verified Discrepancies

The manual claims a "catalogue data model" exists (Section 5 / Section 12 says `12/80` partial) and that there are `34 DbSets` (33 documented + `UserGroupMembership`). **This is false.** The actual `IApplicationDbContext` / `ApplicationDbContext` has **zero** commerce entities: no `Product`, `Category`, `Cart`, `Order`, `Payment`, `Shipment`, `Return`, `Review`, `Ledger`, `SellerProfile`, `Sector`, `FeatureFlag`, etc. The 34 `DbSet`s are all social/LMS/identity entities (Users, Posts, Comments, Courses, Reports, RolePermissions, etc.).

| Manual Claim | Actual Code | Verdict |
| :--- | :--- | :--- |
| Catalogue data model exists | No commerce entities at all | **Incorrect** — must be built from scratch |
| 34 DbSets (33 documented + UserGroupMembership) | Confirmed 34 DbSets but none are commerce | Correct count, wrong semantics |
| `PostType.Product` / `PostType.Service` exist | `PostType` enum exists but no product subtype with variants/SKUs/GST/stock | Cannot reuse — needs new aggregate |
| PostgreSQL wired up | `appsettings.PostgreSQL.json` exists; `AppHost` has `#if (UsePostgreSQL)` blocks, but `Infrastructure.csproj` only references SQL Server + SQLite; `DependencyInjection.cs` routes non-SQL-Server to SQLite | **PostgreSQL not actually wired** — must fix for Phase 1+ |
| Auth = email OTP | `Auth` endpoints: `send-otp`/`verify-otp` are email OTP (via `OtpEmailProvider`). No phone OTP. | Phone OTP must be added |
| Navigation = react-navigation | Confirmed `@react-navigation/native` + native-stack + bottom-tabs | Mobile tabs already exist |
| Existing tests: Domain/Application/Functional/Web | Confirmed; Web acceptance has 2 pre-existing login failures | Baseline captured |

## 3. Existing Tests — Baseline Results

| Project | Result |
| :--- | :--- |
| `Domain.UnitTests` | **6 passed, 0 failed** |
| `Application.UnitTests` | **12 passed, 1 failed** — pre-existing: `ShouldHaveValidConfiguration` AutoMapper test fails on unmapped properties `Medias`, `Course` |
| `Application.FunctionalTests` | **6 passed, 0 failed** (SQLite/Testcontainers-based integration) |
| `Infrastructure.IntegrationTests` | **0 tests** (empty project) |
| `Web.AcceptanceTests` | **0 passed, 2 failed** — pre-existing: `UserCannotLogInWithInvalidCredentials` / `FeatureTearDownAsync` setup errors (Reqnroll hook) |

**Action:** Pre-existing failures are logged; they must not be caused by Phase 1 changes. The existing tests must still pass after Phase 1.

## 4. Auth Flow (Existing)

- ASP.NET Core Identity with bearer tokens (`IdentityConstants.BearerScheme`).
- `MapIdentityApi<ApplicationUser>()` provides `/Auth/login`, `/Auth/register`, `/Auth/logout`, `/Auth/refresh`.
- Custom `/Auth/send-otp`, `/Auth/verify-otp` (email OTP), `/Auth/forgot-password`, `/Auth/reset-password` via `OtpEmailProvider`.
- Phone number is **not** part of `ApplicationUser`; no phone OTP flow exists yet.
- `IUser` (`CurrentUser`) provides `Id`, `Roles`; used by handlers for ownership checks.
- Rate limiters: `auth-credentials` (30/min), `auth-otp` (20/min), `auth-recovery` (10/min) — all IP-based fixed window.

## 5. Mobile Navigation & Feature Flags

- `RootNavigator` decides between `AuthStack`, `AdminStack`, `ModeratorTabs`, `MainTabs` based on `isAuthenticated` / `isAdmin` / `isModerator`.
- `MainTabs.tsx` has hard-coded tabs: Home (FeedStack), Discover, Reels, Learning, Profile.
- `AuthContext.tsx` calls `useGroupMembershipSync(user, token)` on mount and fetches roles via `/Identity/roles`. No seller/KYC state.
- **No feature-flag system exists** — no backend `FeatureFlag` entity, no client-side flag fetching, no `useFeature` / `<FeatureGate>`.
- `RestAuthService.tsx` calls `registerEjabberd` in auth flow (must be removed/gated for marketplace).

## 6. Media Pipeline (Existing)

- `IAwsMediaService` (`AwsS3MediaService`) provides S3 presigned upload URLs.
- `IMediaPublisher` publishes to RabbitMQ queues (`media_image_tasks`, `media_video_tasks`).
- `pythonWorker` processes images/video; currently forces all images to 9:16 JPEG (reels profile) — no product (1:1 WebP) profile.
- No completion callback from worker to .NET API.
- No private/short-lived signed URL serving for KYC/invoice documents.

## 7. Risks for Marketplace Build

| Risk | Details |
| :--- | :--- |
| No commerce core | Everything (Product, Order, Payment, Ledger, etc.) is new — no reuse possible from Post/Course |
| PostgreSQL not wired | Must add `Npgsql` and route PostgreSQL connection strings correctly |
| No feature flags | Must build `FeatureFlag` entity + service + client gating before hiding social features |
| No phone OTP | Must add phone auth + `IMessagingService` fake adapter |
| No authorization policies beyond `CanPurge` | Must add marketplace policies (seller.approve, product.moderate, etc.) |
| Pre-existing test failures | 1 Application.UnitTests + 2 Web.AcceptanceTests failures — must not regress further |
| Secrets | `appsettings*.json` committed; S3 creds read from config. Need `.env.example` + user-secrets guidance |
| Security | Wide-open CORS (`AllowAnyOrigin`), unrestricted `/Identity/self-role`, unprotected media/chat endpoints — fix as part of Phase 1 hygiene |

## 8. Fixes Needed Before/During Phase 1 (Blockers vs Logged)

**Blockers (must fix to build/test):**
- None — backend builds, existing tests baseline established.

**Logged (fix during Phase 1 hygiene, not blocking):**
- PostgreSQL wiring (Phase 1.4+ needs it; dev can stay on SQLite)
- CORS allow-list
- `/Identity/self-role` guard
- `PendingModelChangesWarning` suppression removal
- `PostConfigure<IdentityOptions>` password weakening override

## 9. Conventions to Mirror (Phase 1 Implementation Pattern)

1. **Domain:** entity classes in `Domain/Entities/`, enums in `Domain/Enums/`, constants in `Domain/Constants/`, value objects in `Domain/ValueObjects/`, all inherit `BaseAuditableEntity` for auditable entities.
2. **Application:** `Application/<Feature>/Commands/<Command>.cs` + `<Command>Handler.cs` + `<CommandValidator>.cs`, queries under `Queries/`, DTOs, validators inherit `AbstractValidator<T>`.
3. **Infrastructure:** `IEntityTypeConfiguration<T>` in `Data/Configurations/`, migrations named `YYYYMMDDHHMMSS_<Topic>`, seed in `ApplicationDbContextInitialiser.SeedAsync()`.
4. **Web:** `EndpointGroupBase` classes in `Web/Endpoints/`, `[Authorize]` + policy attributes, `[EndpointName]`/`[EndpointSummary]`/`[EndpointDescription]` attributes, return `TypedResults.Ok/Created/NoContent/NotFound`.
5. **Tests:** NUnit; functional tests use `Testing`/`CustomWebApplicationFactory` with SQLite in-memory per connection; domain unit tests in `Domain.UnitTests`.

## 10. Next Step

Proceed to write `docs/marketplace/phase-1-plan.md` (Task 1.2 of Phase 1), then implement feature flags, roles/accounts, sector config, seller onboarding, and the mobile marketplace shell.
