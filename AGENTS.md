# AGENTS.md — Paws-Co.

Project rules for transforming `Panacee.Sigma` into **Paws-Co.**, an India-first vertical pet-care marketplace.

## Architecture
- **Backend**: .NET 10 Clean Architecture + MediatR CQRS (`src/Panacee.Sigma.{Domain,Application,Infrastructure,Web}`).
- **Mobile/Web**: Expo / React Native (TypeScript) in `sigma-platform/`.
- **Media Worker**: Python FastAPI + RabbitMQ in `pythonWorker/`.

## Database
- **Staging/Prod**: PostgreSQL 16.
- **Local Dev**: SQLite.
- Never disable `PendingModelChangesWarning`.

## Money
- Use integer `long` paise (`PricePaise`, `TotalPaise`, etc.) everywhere.
- Never mix with `decimal` for monetary amounts.

## Storage
- S3-compatible object storage (Cloudflare R2 in prod) + async `pythonWorker`.
- No ImageKit.

## Forbidden Legacy Systems
Do not re-introduce any of the following removed Panacee Sigma systems:
- Ejabberd / XMPP chat
- WatermelonDB
- LMS / Courses / Lessons
- Social Feed / Posts / Stories / Connections
- .NET Aspire AppHost
- Azure Bicep / `azure.yaml`

## Design System Tokens (Flat Editorial)
No gradients or heavy shadows.
- Canvas: `#E8E5DB`
- Surface: `#F7F5ED`
- Subtle: `#EFECE3`
- Primary Ink / CTA: `#252E36`
- Muted Ink: `#77776F`
- Border: `#CFCAC0`
- Accent: `#A88D58`
- Success: `#3E6B48`
- Warning: `#9A6B2F`
- Error: `#9E3B33`

## Default Decisions
- **Guest cart**: Stored in `AsyncStorage` and merged on login.
- **Auth routes**: Consolidated under `/api/auth/*`.
- **COD cap**: ₹3,000 (`300000` paise).
- **Seller KYC**: Optional GSTIN with mandatory PAN + address KYC.

## Verification Commands
- Backend: `dotnet build Sigma.slnx`
- Frontend: `cd sigma-platform && npx tsc --noEmit`
