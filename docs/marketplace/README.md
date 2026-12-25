# Marketplace — Local Setup (Phase 1)

## Prerequisites

- .NET 10 SDK (`global.json` pins `10.0.100-preview.7`)
- Node.js LTS (for mobile)
- SQLite (dev) — bundled with EF Core, no separate install needed
- PostgreSQL (prod) — optional locally; dev uses SQLite

## Backend

### 1. Clone and configure

```bash
cd D:\sigma-main
git checkout -b feature/marketplace
```

### 2. Environment variables / user-secrets

Create `src/Panacee.Sigma.Web/appsettings.Development.json` (or use dotnet user-secrets). Never commit secrets.

Example `appsettings.Development.json` (template — replace values):

```json
{
  "ConnectionStrings": {
    "Panacee.SigmaDb": "Data Source=sigma_marketplace_dev.db"
  },
  "AwsS3": {
    "Region": "eu-north-1",
    "AccessKey": "REPLACE_ME",
    "SecretKey": "REPLACE_ME",
    "Bucket": "sigma-marketplace-dev"
  },
  "Smtp": {
    "Host": "localhost",
    "Port": 1025,
    "From": "noreply@sigma.local"
  },
  "Messaging": {
    "Provider": "Fake",
    "SmsApiKey": "REPLACE_ME"
  },
  "AllowedOrigins": [
    "http://localhost:8081",
    "exp://localhost:8081"
  ]
}
```

Provide a `.env.example` at repo root listing required variables (no real values).

### 3. Build

```bash
dotnet build Sigma.slnx
```

### 4. Run (dev, SQLite)

```bash
cd src/Panacee.Sigma.Web
dotnet run
```

The API listens on `http://localhost:5000` (HTTP in dev) and `https://localhost:5001`. Scalar docs at `/scalar`.

On first run, the database is migrated and seeded automatically via `ApplicationDbContextInitialiser`.

### 5. Run tests

```bash
dotnet test Sigma.slnx
```

Per-project:

```bash
dotnet test tests/Domain.UnitTests/Panacee.Sigma.Domain.UnitTests.csproj
dotnet test tests/Application.UnitTests/Panacee.Sigma.Application.UnitTests.csproj
dotnet test tests/Application.FunctionalTests/Panacee.Sigma.Application.FunctionalTests.csproj
```

Pre-existing baseline: `Application.UnitTests` has 1 pre-existing AutoMapper mapping failure; `Web.AcceptanceTests` has 2 pre-existing login-feature failures. These must not increase.

## Mobile

### 1. Install dependencies

```bash
cd sigma-platform
npm install
```

### 2. Configure API base URL

Edit `sigma-platform/utils/CONSTANTS.ts` (or `.env`) to point at your running backend, e.g.:

```
API_BASE_URL=http://<your-machine-ip>:5000
```

For a physical device/emulator, use your machine's LAN IP, not `localhost`.

### 3. Run

```bash
npx expo start
```

Press `w` for web, `a` for Android emulator, `i` for iOS simulator.

## Seed Accounts (after first run)

| Role | Email / Phone | Password | Notes |
| :--- | :--- | :--- | :--- |
| Admin | administrator@localhost | Administrator1! | Seeded by initialiser |
| Admin | roysuman251120012@gmail.com | suman123! | Seeded by initialiser |
| Buyer | buyer1@local | Testing1234! | Seed via Phase 1 seed script |
| Buyer | buyer2@local | Testing1234! | Seed via Phase 1 seed script |
| Seller (Approved) | seller-approved@local | Testing1234! | Seed via Phase 1 seed script |
| Seller (Submitted) | seller-submitted@local | Testing1234! | Seed via Phase 1 seed script |
| Seller (Rejected) | seller-rejected@local | Testing1234! | Seed via Phase 1 seed script |
| Support Agent | support@local | Testing1234! | Seed via Phase 1 seed script |

> Exact seed data is defined in the Phase 1 seed implementation (`ApplicationDbContextInitialiser.SeedAsync()` / a dedicated marketplace seeder). Phone OTP uses the fake adapter — OTPs are written to the console/log.

## Feature Flags (default state)

| Flag | Default | Audience |
| :--- | :--- | :--- |
| `marketplace` | `true` | All |
| `social_feed` | `false` | All |
| `reels` | `false` | All |
| `stories` | `false` | All |
| `connections` | `false` | All |
| `learning` | `false` | All |
| `xmpp_chat` | `false` | All |
| `cod` | `true` | All |
| `seller_onboarding` | `true` | All |
| `hindi_ui` | `true` | All |

Toggle via `PUT /api/Admin/FeatureFlags/{key}` (admin only) or directly in the `FeatureFlags` table.

## How to Toggle Flags in the Mobile App

Flags are fetched at app start via `GET /api/FeatureFlags` and cached. Use `useFeature('social_feed')` and `<FeatureGate flag="social_feed">` to gate UI. Social tabs/screens render only when their flag is `true`.

## Seller Onboarding Flow (Demo)

1. Register as a new user via phone OTP (fake adapter — OTP in logs).
2. Choose "I want to sell" → taken to seller KYC wizard.
3. Enter business info (store name, GSTIN, PAN, business type, address).
4. Add pickup address.
5. Upload KYC documents (GST certificate, PAN card, etc.) — stored privately.
6. Submit → status `Submitted`.
7. Admin opens `/api/Admin/Sellers` queue, reviews documents (signed URLs), approves or rejects with reason.
8. On approval, the user gains the `Seller` role and can access seller endpoints.

## Repo Hygiene (Phase 1)

- No secrets committed.
- No destructive commands run.
- Pre-existing social code retained behind feature flags.
- Additive migrations only.
