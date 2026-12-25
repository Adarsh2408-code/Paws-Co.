# Paws-Co.

An India-first vertical pet-care marketplace built with a **.NET 10 Clean Architecture API**, an **Expo / React Native** mobile & web buyer/seller app, a **Vite + React** admin & seller operations web portal, and an asynchronous **Python FastAPI + RabbitMQ** media processing worker.

## Architecture

| Component | Path | Stack |
| --- | --- | --- |
| Backend API | `src/Panacee.Sigma.{Domain,Application,Infrastructure,Web}` | .NET 10, MediatR CQRS, EF Core (SQLite dev / PostgreSQL 16 prod), RabbitMQ, S3/R2 |
| Buyer & Seller Mobile/Web App | `sigma-platform/` | Expo / React Native (TypeScript), TanStack Query, React Navigation, AsyncStorage |
| Admin & Seller Web Portal | `web-portal/` | Vite, React 19, TypeScript, TanStack Query, React Router (Cloudflare Pages ready) |
| Media Processing Worker | `pythonWorker/` | Python FastAPI, RabbitMQ (`pika`), PyVips (WebP presets), FFmpeg (H.264 MP4), boto3 (S3/R2) |
| E2E Test Suite | `playWright/` | Playwright (TypeScript) |

### Core Marketplace Conventions
- **Money:** Stored strictly as integer `long` paise (`PricePaise`, `TotalPaise`, etc.) and formatted via `formatPaise()` (`₹X,XXX` / `₹X,XXX.XX`).
- **COD Cap:** ₹3,000 (`300000` paise).
- **Seller KYC:** Mandatory PAN + pickup address; GSTIN is optional.
- **Guest Cart:** Stored in `AsyncStorage` and merged via `POST /api/cart/merge` immediately on login.
- **Media Storage:** Streaming uploads to S3-compatible object storage (Cloudflare R2 in production) + durable RabbitMQ queue (`media.process`) with dead-letter queue (`media.process.dlq`) and HMAC-SHA256 completion callbacks.
- **Design System:** Warm flat editorial palette (no gradients or heavy shadows) defined in `sigma-platform/theme/tokens.ts` and `web-portal/src/styles/theme.css`.

---

## Local Development Setup

### Prerequisites
- .NET 10 SDK
- Node.js 20+ (and `npm` / `pnpm`)
- Python 3.12+ with `ffmpeg` and `libvips`
- Docker & Docker Compose

### 1. Start Infrastructure (PostgreSQL 16 + RabbitMQ)
```bash
docker compose up -d postgres rabbitmq
```
- PostgreSQL: `localhost:5432` (db: `pawsco`, user: `pawsco`, password: `pawsco_dev_password`)
- RabbitMQ AMQP: `localhost:5672` | Management UI: `http://localhost:15672` (`guest` / `guest`)

### 2. Run Database Migrations & Start the .NET API
```bash
# Apply EF Core migrations
dotnet ef database update \
  --project src/Panacee.Sigma.Infrastructure \
  --startup-project src/Panacee.Sigma.Web

# Run the API (default SQLite dev or PostgreSQL via DatabaseProvider)
dotnet run --project src/Panacee.Sigma.Web
```
Scalar OpenAPI UI is served at `http://localhost:5000/scalar`.

### 3. Start the Python Media Worker
```bash
cd pythonWorker
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000
```
Health check: `GET http://localhost:8000/health`.

### 4. Start the Expo Mobile / Web App
```bash
cd sigma-platform
cp .env.example .env
npm ci --legacy-peer-deps
npx expo start
```
For Expo Web E2E on port `8082`:
```bash
npx expo start --web --localhost -p 8082
```

### 5. Start the Admin & Seller Web Portal
```bash
cd web-portal
cp .env.example .env
npm ci
npm run dev
```
Runs at `http://localhost:5173` (ensure `http://localhost:5173` is listed in `Cors:AllowedOrigins` in your local `src/Panacee.Sigma.Web/appsettings.Development.json`).

---

## Environment Variable Matrix

| Variable | Service | Required (Prod) | Description |
| --- | --- | --- | --- |
| `ConnectionStrings__Panacee.SigmaDb` | API | Yes | PostgreSQL 16 connection string (SQLite in local dev) |
| `DatabaseProvider` | API | Yes | `PostgreSQL` (prod/staging) or `Sqlite` (local dev) |
| `Cors__AllowedOrigins__0` | API | Yes | Explicit non-wildcard allowed origins (portal & web app) |
| `AwsS3__BucketName` | API | Yes | S3 / Cloudflare R2 bucket name |
| `AwsS3__ServiceURL` | API | R2/MinIO | Cloudflare R2 / MinIO endpoint URL |
| `AwsS3__ForcePathStyle` | API | Optional | `true` for MinIO / path-style R2 |
| `AwsS3__Region` | API | Yes | `auto` for R2 or AWS region (e.g. `ap-south-1`) |
| `AwsS3__AccessKey` / `AwsS3__SecretKey` | API | Yes | Storage credentials |
| `AwsS3__PublicBaseUrl` | API | Yes | CDN / public bucket base URL |
| `MediaWorker__CallbackSecret` | API | Yes | Shared HMAC-SHA256 secret for `/api/internal/media/{id}/complete` |
| `MediaWorker__CallbackBaseUrl` | API | Yes | Internal/public API URL reachable by `pythonWorker` |
| `RabbitMQ__HostName` / `UserName` / `Password` | API | Yes | RabbitMQ connection settings |
| `Razorpay__KeyId` / `Razorpay__KeySecret` | API | Yes | Payment gateway keys (uses mock gateway in dev if unset) |
| `Payments__CodCapPaise` | API | Optional | COD maximum in paise (default `300000` = ₹3,000) |
| `ShippingWebhook__Secret` | API | Yes | HMAC secret for `/api/webhooks/shipping` |
| `RABBITMQ_HOST` / `PORT` / `USER` / `PASS` | Worker | Yes | RabbitMQ broker connection |
| `S3_ENDPOINT_URL` / `S3_FORCE_PATH_STYLE` | Worker | R2/MinIO | Cloudflare R2 / MinIO endpoint |
| `AWS_ACCESS_KEY` / `AWS_SECRET_KEY` / `AWS_BUCKET_NAME` | Worker | Yes | Worker object storage credentials |
| `MEDIA_CALLBACK_BASE_URL` / `MEDIA_CALLBACK_SECRET` | Worker | Yes | API callback URL & matching HMAC-SHA256 secret |
| `EXPO_PUBLIC_API_BASE_URL` | Mobile | Yes | HTTPS API base URL (e.g. `https://api.pawsco.in/api/`) |
| `VITE_API_BASE_URL` | Web Portal | Yes | HTTPS API base URL (e.g. `https://api.pawsco.in/api`) |

---

## Verification Commands

```bash
# Backend
dotnet build Sigma.slnx && dotnet test Sigma.slnx

# Mobile app
cd sigma-platform && npx tsc --noEmit && npm test

# Admin & Seller Web Portal
cd web-portal && npx tsc --noEmit && npm run build

# Python Media Worker
cd pythonWorker && pytest -v

# Playwright E2E (typecheck + run against local web/API)
cd playWright && npx tsc --noEmit
cd playWright && pnpm test:e2e
```

---

## Staging & Production Deployment Checklist (India Region)

Target stack: **India VPS (Mumbai/Bengaluru)** + **Managed PostgreSQL 16** + **Cloudflare R2** + **Cloudflare Pages**.

- [ ] **Database:** Provision Managed PostgreSQL 16 in `ap-south-1` / India region with automated daily backups, point-in-time recovery (PITR), and SSL enforced.
- [ ] **Migrations:** Run EF Core migrations as a separate deploy step before rolling out API containers (never rely on runtime DB drop/recreate).
- [ ] **Secrets:** Store `MediaWorker__CallbackSecret`, `Razorpay__*`, `AwsS3__*`, and DB credentials in environment/secret manager; never commit `.env` or `appsettings.json`.
- [ ] **CORS & TLS:** Configure explicit non-wildcard `Cors__AllowedOrigins`, terminate TLS via reverse proxy (Caddy/Nginx/Cloudflare), enforce HTTPS redirects.
- [ ] **RabbitMQ:** Enable durable queues (`media.process`, `media.process.dlq`) and monitor DLQ depth with alerts.
- [ ] **Object Storage (Cloudflare R2):** Configure bucket, API tokens scoped to bucket, custom CDN domain (`AwsS3__PublicBaseUrl`), and lifecycle rule for orphaned `raw/` uploads.
- [ ] **Web Portal (Cloudflare Pages):** Connect `web-portal/` with build command `npm run build`, output directory `dist`, and `VITE_API_BASE_URL` env var (`public/_redirects` handles SPA fallback).
- [ ] **Backups & Observability:** Schedule daily `pg_dump` off-site verification, test restore drill monthly, ship structured Serilog / JSON worker logs, and alert on `/health` failures.
- [ ] **Legal & Payments:** Verify Razorpay live webhook secret, GST invoicing rules, COD cap (`300000` paise), and seller KYC approval workflow before opening public traffic.
