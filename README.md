# Paws-Co.

A flat editorial, multi-seller pet care marketplace built with **.NET**, **PostgreSQL**, **RabbitMQ**, **Python media worker**, and **React Native (Expo)**.

## Technology Stack

- **Backend API**: ASP.NET Core / Clean Architecture (`Sigma.slnx`, `src/`)
- **Database**: PostgreSQL with Entity Framework Core
- **Messaging**: RabbitMQ (async media processing & events)
- **Media Worker**: Python (`pythonWorker/`)
- **Mobile App**: React Native + Expo SDK 54 + TypeScript + TanStack Query (`sigma-platform/`)
- **E2E Testing**: Playwright (`playWright/`)
- **CI**: GitHub Actions (`.github/workflows/ci.yml`)

## Repository Architecture

```text
.
├── src/                  # .NET Clean Architecture backend (Web, Application, Domain, Infrastructure)
├── tests/                # .NET unit & integration tests
├── sigma-platform/       # Expo React Native buyer mobile app (design system, API layer, buyer journey)
├── pythonWorker/         # Python RabbitMQ media processing worker
├── playWright/           # Playwright E2E marketplace test suite
├── infra/                # Infrastructure as Code / Docker configs
├── .github/workflows/    # GitHub Actions CI pipeline
└── Sigma.slnx            # .NET solution file
```

## Local Development Setup

### Backend (.NET API)
```powershell
dotnet build Sigma.slnx
dotnet test Sigma.slnx
```

### EF Core Migrations
```powershell
dotnet ef migrations add <MigrationName> --project src/Panacee.Sigma.Infrastructure --startup-project src/Panacee.Sigma.Web
dotnet ef database update --project src/Panacee.Sigma.Infrastructure --startup-project src/Panacee.Sigma.Web
```

### Python Media Worker
```powershell
cd pythonWorker
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
pytest -v
```

### Mobile App (Expo / React Native)
```powershell
cd sigma-platform
npm install
npx tsc --noEmit
npm test
npm start
# For Expo Web (targeted by Playwright on port 8082):
npm run web
```

### Playwright E2E Tests
```powershell
cd playWright
npm install
npx tsc --noEmit
npx playwright test
```

## Environment Variable Matrix

| Area | Variable | Purpose |
| --- | --- | --- |
| Mobile (`sigma-platform`) | `API_BASE_URL` | Backend REST API base URL (configured in `utils/CONSTANTS.ts`) |
| Playwright (`playWright`) | `E2E_BASE_URL` | Expo Web URL (default `http://localhost:8082`) |
| Playwright (`playWright`) | `E2E_API_BASE_URL` | Backend API URL (default `http://localhost:5000`) |
| Playwright (`playWright`) | `E2E_BUYER_EMAIL` / `E2E_BUYER_PASSWORD` | Seeded buyer account for auth E2E |
| Backend (`src`) | `ConnectionStrings__DefaultConnection` | PostgreSQL connection string (do not commit secrets) |
| Backend (`src`) | `RabbitMQ__*` | RabbitMQ host, port, credentials |
| Backend (`src`) | `Razorpay__*` | Razorpay keys (server-side only; never in mobile app) |

## Deployment & Production Readiness Checklist

- **Managed PostgreSQL**: Provision an India-region managed Postgres instance, enable automated daily snapshots and point-in-time recovery, and run EF Core migrations as a release step.
- **RabbitMQ**: Use a managed/HA broker with TLS enabled and durable queues for media jobs.
- **Cloudflare R2 Storage**: Store product images/videos in an R2 bucket with WebP card/full variants and public CDN caching.
- **Cloudflare Pages**: Deploy `web-portal` / static Expo Web build with environment-specific API URLs.
- **India VPS / Container Deployment**: Place the .NET API behind HTTPS reverse proxy, restrict DB/RabbitMQ to private networking, configure health checks, structured logs, and zero-downtime restarts.
- **Backup & Recovery**: Verify weekly restore drills from PostgreSQL backups and R2 object versioning.
