# Vertical Marketplace — Idea Master Document

> **Working name:** SIGMA Market *(placeholder — final brand name TBD)*
> **Version:** 1.0 · **Date:** 22 Nov 2026 · **Status:** Draft for team alignment
> **Purpose:** The single source of truth for *what* we are building, *why*, *for whom*, and *how it works*. Engineering details live in `SIGMA_ARCHITECTURE_AND_SYSTEM_MANUAL.md`. The build instructions for the CLI agent live in `CLI_AGENT_PHASED_PROMPT.md`.
> **Rule:** If code, a decision, or a plan disagrees with this document, raise it in the team channel and update this file in the same change. Never let it go stale.

---

## 0. Document control

| Version | Date | Change | By |
| :--- | :--- | :--- | :--- |
| 1.0 | 22 Nov 2026 | First full draft | — |

**How to propose a change:** edit the relevant section, add a row above, and record any decision in section 17 (Decisions Log).

**Assumptions made in this version (please confirm or correct):**
1. **Launch sector = Pet care** (top-ranked option from our market research). The platform is built *sector-configurable*, so changing sector is configuration + seller onboarding, not a rebuild (see section 4.2 and Appendix A).
2. **Launch geography = one city cluster** with strong Tier-2/3 friendliness (city TBD — see section 17).
3. **Existing codebase = SIGMA** (.NET 10 Clean Architecture backend, React Native/Expo mobile app, Python media worker) is the technical base.
4. Payments via an RBI-regulated gateway with marketplace split support (Razorpay-class), shipping via a courier aggregator (Shiprocket-class). Final vendor choice is an open decision.

---

## 1. The idea in one page

**One-liner:** A focused, trust-first online marketplace app where customers buy everything in *one field* (starting with pet care) from *verified vendors*, with low seller commissions, cash-on-delivery that actually works in smaller cities, and delivery handled through courier partners.

**Think:** "Flipkart, but only for one category — and better at that category than Flipkart can afford to be."

**How it bridges the vendor–customer gap**

| Gap today | What we do |
| :--- | :--- |
| Small and local vendors can't afford big-marketplace commissions or the complexity of selling online | Low commission, simple seller app, catalogue help, quick payouts |
| Customers can't tell genuine from fake, or find the right product for their need | Verified sellers, "genuine product" badge, category-specific filters and guidance |
| Smaller-city customers prefer cash and fear scams | COD with confirmation, clear return policy, order tracking, Hindi + English |
| Generic marketplaces bury niche products in noise | One focused catalogue, structured by what buyers actually care about (e.g. pet type, breed, life stage) |

**Core promise to buyers:** *"The right product, genuine, delivered, with an easy return."*
**Core promise to sellers:** *"Reach buyers beyond your neighbourhood, keep more of each sale, get paid fast."*

---

## 2. Why now — market evidence

> Figures below come from analyst and industry reports gathered in Nov 2026. They are **directional estimates**, not guarantees. Definitions differ between sources, so treat numbers as ranges. Re-verify before using them in investor or public material.

- **Online retail is growing fast again.** Redseer projects India's online retail market will cross **$90B in 2026**, growing about **22–24%**, the quickest pace in five years, driven by everyday categories like grocery rather than mobile phones.
- **Growth is moving to smaller cities.** Per Bain and Flipkart's 2026 report (via ClickPost's summary), Tier-2+ cities contribute about **half of incremental orders and ~65% of new shoppers**, while only **25–30% of their internet users shop online** — large headroom.
- **Habit-driven niches are winning.** ClickPost's D2C report (FY2026) ranks year-on-year growth: sleep & comfort +69%, wellness +46%, skincare/beauty +39%, **pet care +36%**. YourStory (Jan 2026) calls pet care a breakout category in quick commerce.
- **Long-tail categories are real money.** An exchange4media report notes niche/long-tail categories crossed about **$19B in 2025**.
- **Giants dominate generic retail.** Flipkart holds an estimated 50–60% of e-commerce GMV (ICICI Securities, May 2026). Competing head-on in general goods is not realistic.
- **Sellers feel the squeeze.** Big marketplaces typically take **15–30%** all-in (referral, closing, logistics fees) and settle in 7–14 days, versus roughly **3–5%** on the open ONDC network (Razorpay blog). Return-to-origin (RTO) runs **20–35%** in some categories, and about **80% of Tier-2/3 shoppers still prefer to pay cash** (Razorpay).
- **Open commerce rails exist.** ONDC crossed 500 million cumulative transactions in July 2026 — a possible later distribution channel (section 11.8).

**What this tells us:** the opportunity is *not* "another general store". It is a *focused, trusted, low-commission, COD-friendly* store for one repeat-purchase field, serving customers and sellers the giants under-serve.

---

## 3. Problems we solve

### 3.1 For buyers
1. **Authenticity doubt** — fake or unclear-origin products, especially in food/health-adjacent categories.
2. **Discovery pain** — hard to find the *right* product (for pets: right food for breed, age, size).
3. **Trust in payment & delivery** — fear of prepaid scams; need COD; want tracking and easy returns.
4. **Local availability** — good local shops exist but aren't online.

### 3.2 For sellers (local shops, brands, distributors)
1. **High commissions** and fee creep on big marketplaces.
2. **Cataloguing and listing friction** — photos, descriptions, categories.
3. **Delayed settlement** (7–14 days) hurting cash flow.
4. **RTO and COD losses** — paying logistics twice on failed orders.
5. **No visibility** — buried among thousands of unrelated sellers.

### 3.3 For the platform (us)
Marketplace cold-start (supply and demand each need the other), thin unit economics if AOV and repeat rate are low, and operational complexity (returns, disputes). The plan in this document is built around those realities.

---

## 4. Strategy

### 4.1 Vertical-first
We go deep in **one field**, not wide. Depth means: category-specific attributes and filters, curated and verified supply, specialist content/guidance, and operations tuned to that category's logistics and returns.

### 4.2 Launch sector — Pet care (default assumption)

Selection criteria and how our top candidates scored (qualitative, from research):

| Criterion | Pet care | Wellness/nutrition | 2W & auto parts | Niche B2B (one trade) |
| :--- | :--- | :--- | :--- | :--- |
| Demand growth | High (+36% D2C) | Very high (+46%) | Moderate; online share only 0–5% | High but slower sales cycle |
| Repeat purchase | **Very high** (food, treats, litter) | High | Low–moderate | High |
| Fragmented / trust gap | High | High (authenticity) | Very high (fitment, genuine parts) | Very high |
| Dominated by giants | Partly (but niche players exist) | Partly | No, but catalogue is hard | No |
| Logistics ease (light, low-fragile) | Good | Good | Mixed (fitment returns) | Mixed |
| Regulatory load | Low–moderate | **Higher** (claims, FSSAI/AYUSH) | Low | Low |
| **Verdict** | **Primary launch pick** | Strong second | Good for workshops, complex catalogue | Best if team has trade contacts |

**The platform is sector-configurable.** Categories, attributes, filters, policies and onboarding copy come from a *Sector Configuration* (Appendix A). Swapping to another sector later is a configuration and supply task.

### 4.3 Geography
- **Phase A (pilot):** one city cluster where the team can personally recruit sellers and support customers. Radius defined by courier serviceability and seller density.
- **Phase B:** expand to nearby Tier-2/3 cities where COD preference is highest and big marketplaces are least differentiated.
- **Nationwide shipping** is possible via courier aggregators, but we market and service only the pilot area until fulfilment quality is proven.

### 4.4 Positioning statement
*For [pet owners] who [want genuine products that suit their pet and deliver reliably], [SIGMA Market] is the [specialist marketplace] that [verifies every seller, shows what actually fits your pet, and supports COD with easy returns]. Unlike general marketplaces, we [only do this one thing, and charge sellers far less].*

### 4.5 Differentiators (what we actually build to win)
1. **Verified seller + genuine-product programme** (badges, seller KYC, complaint-driven delisting).
2. **Fit-first discovery** — filters and "my pet profile" (pet type, breed, age, size, dietary needs) so buyers see what suits them.
3. **COD done right** — confirmation by OTP/WhatsApp call-back, order value limits, risk scoring to cut RTO.
4. **Low take rate + fast settlement** — attracts quality local sellers.
5. **Replenishment engine** — reorder in one tap, subscribe-and-save for recurring items, refill reminders.
6. **Local language + low-bandwidth UX** — Hindi + English first; fast on mid-range phones.

### 4.6 Non-goals (v1)
- No live animals, prescription medicines, or regulated veterinary drugs.
- No social feed, reels, stories or "creator" features in the buyer experience (SIGMA code remains, hidden behind flags).
- No own warehouses or own delivery fleet (use sellers' stock + courier aggregator).
- No cross-border selling.
- No general-category expansion until the pilot sector's KPIs are healthy.

---

## 5. Users and personas

| Persona | Who | Goals | Key needs from us |
| :--- | :--- | :--- | :--- |
| **Buyer** | Pet owner, 22–45, mid-range smartphone, Tier-1/2/3 city | Right, genuine product; fair price; reliable delivery | Fit filters, trust signals, COD, tracking, easy return, Hindi UI |
| **Seller — local shop** | Pet shop / distributor with a counter and some stock | New customers, no big fees, simple tools | Mobile-first seller app, quick onboarding, WhatsApp-style simplicity, fast payout |
| **Seller — brand/D2C** | Small pet brand | Reach and repeat orders, brand page | Bulk upload, storefront, analytics, ads later |
| **Admin / Ops** | Our team | Keep quality high, resolve issues, track money | Seller approval, catalogue QA, order/return/dispute tools, finance dashboard |
| **Support agent** | Our team | Resolve customer/seller issues quickly | Order timeline, refund tools, templates |
| **Courier partner** | Via aggregator | Pick up and deliver | Accurate labels, pickup schedules |

---

## 6. Product principles

1. **Trust before growth.** Every feature is judged by whether it increases buyer or seller trust.
2. **Simplicity for sellers.** If a shop owner can't list a product in two minutes on a phone, we failed.
3. **Money is sacred.** Every rupee is traceable in a ledger; payments and refunds are idempotent and auditable.
4. **Config over code** for sector-specific things (categories, attributes, policies).
5. **Fast on cheap phones and slow networks.**
6. **Measure everything that matters** (conversion, RTO, seller activation, repeat rate).
7. **Don't break SIGMA.** New marketplace modules are additive; legacy social code is flagged off, not deleted.

---

## 7. Feature scope

Legend: **M** = MVP (must launch), **S** = Soon after launch, **L** = Later. "Phase" refers to the five build phases in section 15.

### 7.1 Buyer app

| Feature | Priority | Phase |
| :--- | :--- | :--- |
| Sign up / login (phone OTP + email), profile | M | 1 |
| Language: English + Hindi | M (basic) / S (full) | 1 / 5 |
| Home: banners, categories, featured, "buy again" | M | 2 |
| Category browse, search, filters, sort | M | 2 |
| Product detail: gallery, variants, price/MRP, delivery check by pincode, seller info, reviews | M | 2 |
| Seller storefront page | M | 2 |
| Wishlist | S | 5 |
| Cart (multi-seller), coupons | M | 3 |
| Address book, pincode serviceability | M | 3 |
| Checkout: UPI/cards/netbanking (prepaid), COD with confirmation | M | 3 |
| Order list, order detail, tracking timeline | M | 3 / 4 |
| Cancel order, return/refund request | M | 4 |
| Ratings and reviews (verified purchase) | M | 4 |
| Push + SMS/WhatsApp notifications | M | 3–4 |
| "My pets" profile → personalised filters and recommendations | S | 5 |
| Reorder in one tap; subscribe-and-save | S | 5 |
| Referral and loyalty | L | — |
| Buyer–seller chat | L (start with order-scoped messages) | 4/5 |

### 7.2 Seller app / dashboard

| Feature | Priority | Phase |
| :--- | :--- | :--- |
| Seller registration, GST/PAN/address/KYC, store profile | M | 1 |
| Product create/edit with category attributes, images, variants, stock | M | 2 |
| Bulk upload (CSV) | M | 2 |
| Order inbox: accept/reject, pack, print label, schedule pickup | M | 3 / 4 |
| Returns handling | M | 4 |
| Earnings, statements, payout status | M | 4 |
| Ratings view and response | S | 4 |
| Promotions/coupons by seller | S | 5 |
| Sales analytics | S | 5 |
| Sponsored listings | L | — |

### 7.3 Admin / Ops console

| Feature | Priority | Phase |
| :--- | :--- | :--- |
| Seller approval queue (KYC review) | M | 1 |
| Category/attribute/sector configuration | M | 1–2 |
| Product moderation queue | M | 2 |
| Order management, manual refund/cancel | M | 3 |
| Shipment monitoring, NDR/RTO handling | M | 4 |
| Commission rules, settlement runs, payout approvals | M | 4 |
| Reports/abuse, disputes, support tickets | M | 4 |
| KPI dashboards | S | 5 |
| Content (banners, featured collections) | M | 2 |

### 7.4 Platform / non-functional (always on)
Security, audit logs, rate limiting, observability, backups, feature flags, i18n, accessibility basics, performance budgets (section 11.9).

---

## 8. How the app functions — end-to-end journeys

### 8.1 Buyer journey
1. **Onboard:** install → choose language → sign in with phone OTP → (optional) add pet profile.
2. **Discover:** home shows categories (Dog food, Cat food, Treats, Grooming, Accessories…), "buy again" and curated collections. Search with suggestions; filters by pet type, breed size, life stage, brand, price, rating, seller verification.
3. **Decide:** product page shows photos, variants (weight packs), MRP vs selling price, seller badge, delivery estimate for their pincode, reviews, and a clear return policy.
4. **Cart & checkout:** items from multiple sellers in one cart; address selection; serviceability check; coupon; payment method — UPI/card/netbanking, or COD (with order-value limit and confirmation step).
5. **Track:** order screen shows a timeline (Confirmed → Packed → Shipped → Out for delivery → Delivered). Push/WhatsApp updates.
6. **After delivery:** rate product and seller; if there's a problem, start a return within the policy window; refund is shown with expected timeline.
7. **Retain:** reorder, refill reminders, subscribe-and-save, personalised picks from pet profile.

### 8.2 Seller journey
1. **Apply:** register as a seller; provide business details, GST (if applicable), PAN, pickup address, and payout account (stored with the payment provider, not as raw data in our DB).
2. **Verification:** admin reviews KYC → approved/rejected with reason. Approved sellers get a store page.
3. **List products:** choose category → form shows that category's required attributes → upload photos (processed automatically) → set variants, price, MRP, stock, GST rate/HSN. Or bulk-upload CSV. Products go to moderation, then go live.
4. **Receive orders:** push notification + inbox. Accept (or auto-accept) within SLA → pack → generate shipping label → pickup is scheduled via the courier aggregator.
5. **Handle issues:** returns, cancellations, buyer questions.
6. **Get paid:** after delivery and return window, the order's amount minus commission/fees enters settlement; payout is made on the schedule; seller sees statement.

### 8.3 Admin journey
1. Review seller applications and product submissions.
2. Watch the order pipeline: stuck orders, late shipments, high-RTO pincodes.
3. Resolve disputes and refunds with the order timeline and full audit trail.
4. Run settlement cycles; approve payouts; export finance reports.
5. Monitor KPIs and fraud signals; suspend sellers/products when needed.

---

## 9. Order, payment and money flows

### 9.1 Order structure
- **Order** = what the buyer checks out (one payment, one address).
- **SubOrder** = the portion fulfilled by one seller (own shipment, own status, own settlement).
- **OrderItem** = line items inside a SubOrder.
This is how multi-seller carts work without confusing buyers or sellers.

### 9.2 SubOrder state machine

```mermaid
stateDiagram-v2
    [*] --> PendingPayment: Prepaid order created
    [*] --> PendingConfirmation: COD order created
    PendingPayment --> Confirmed: Payment captured
    PendingPayment --> Cancelled: Payment failed / expired
    PendingConfirmation --> Confirmed: Buyer confirms (OTP / call-back)
    PendingConfirmation --> Cancelled: No confirmation in time
    Confirmed --> Accepted: Seller accepts (or auto)
    Confirmed --> Cancelled: Seller rejects / buyer cancels
    Accepted --> Packed: Seller packs, label generated
    Packed --> Shipped: Courier pickup scan
    Shipped --> OutForDelivery
    OutForDelivery --> Delivered
    OutForDelivery --> DeliveryFailed: NDR
    DeliveryFailed --> OutForDelivery: Re-attempt
    DeliveryFailed --> RTOInitiated: Max attempts / buyer refuses
    RTOInitiated --> RTODelivered: Back to seller
    Delivered --> ReturnRequested: Within return window
    ReturnRequested --> ReturnApproved
    ReturnRequested --> ReturnRejected
    ReturnApproved --> ReturnPickedUp
    ReturnPickedUp --> ReturnReceived
    ReturnReceived --> Refunded
    Delivered --> Completed: Return window closed
    Cancelled --> [*]
    Refunded --> [*]
    Completed --> [*]
    RTODelivered --> [*]
```

### 9.3 Prepaid payment flow
1. Server creates the order and a payment-provider order (amount in paise, receipt = our order id).
2. App opens the provider checkout; buyer pays.
3. **Source of truth is the provider's signed webhook**, not the app's callback. We verify the signature, record the event (idempotent), mark payment captured, confirm the order.
4. Stock reservation held during payment (expires if unpaid).

### 9.4 COD flow (designed to cut RTO)
1. Eligibility check: pincode serviceable for COD, order value within limit, buyer risk score acceptable (new vs repeat, past RTOs).
2. Order created as *PendingConfirmation*; buyer confirms via OTP/WhatsApp/automated call within a time window.
3. Optional nudge: small discount or points to switch to prepaid.
4. On delivery, courier collects cash and remits via the aggregator; **COD remittance is tracked as receivable** until confirmed.

### 9.5 Returns and refunds
- Return window per category (e.g. food items: only for damaged/wrong/expired; accessories: 7 days) — set in sector configuration.
- Reasons + photos; admin or rules approve; reverse pickup via courier.
- Refund to original payment method (prepaid) or to bank/UPI/store credit (COD). Every refund creates a ledger entry and an audit log.

### 9.6 Commission and settlement
- **Commission** = percentage by category (+ optional fixed fee), computed per SubOrder at delivery.
- **Settlement:** amount payable to seller = item total (+ seller-borne shipping, if any) − commission − applicable fees/taxes − refunds/chargebacks. Settled after *delivery + return window* on a fixed cycle (e.g. weekly), with a faster option for trusted sellers later.
- All money movements are recorded in a **ledger** (double-entry style): buyer payments, commissions, seller payables, refunds, payouts, adjustments.
- Payout uses the provider's route/payout product or manual CSV payout for the very first sellers; automate once volume justifies.

---

## 10. Business model and illustrative unit economics

### 10.1 Revenue streams
1. **Commission** on each delivered order (core).
2. **Seller subscription / premium tools** (later).
3. **Sponsored listings and brand storefront ads** (later, once traffic exists).
4. **COD handling fee** (from buyer, optional) and **delivery fee** below a free-shipping threshold.
5. **Subscribe-and-save** drives repeat GMV (retention, not a direct stream).

### 10.2 Proposed commission bands (to validate with real sellers)
Target is clearly below the 15–30% big-marketplace range. Starting hypothesis: **~8–12%** by category, with a lower introductory rate for the first sellers.

### 10.3 Illustrative order (numbers are assumptions, not forecasts)

| Item | Value |
| :--- | :--- |
| Average order value (AOV) | ₹900 |
| Commission at 10% | ₹90 |
| Payment gateway fee (~2% of AOV, if platform absorbs) | −₹18 |
| Support/ops allocation per order | −₹10 to −₹20 |
| **Contribution before marketing** | **≈ ₹52–62** |

**Insight:** at this take rate, one order doesn't pay back customer acquisition cost. The model works through **repeat purchases, higher AOV (bundles, bigger packs), low RTO and organic/community acquisition**. This is why the replenishment engine and COD-risk controls are core features, not extras.

### 10.4 Break-even logic
Contribution per order × orders per active buyer per year × active buyers must exceed fixed costs (team, cloud, support). Track CAC, repeat rate and RTO weekly (section 14).

---

## 11. Technical architecture (target)

### 11.1 Principle
Build the marketplace as **new, additive modules** on the existing SIGMA Clean Architecture backend and Expo app. Keep layering: Domain → Application (CQRS/MediatR, FluentValidation) → Infrastructure (EF Core, providers) → Web (Minimal API groups). Hide social features with feature flags; do not delete them.

### 11.2 Target system diagram

```mermaid
flowchart TB
    subgraph Clients
        Buyer["Buyer app (Expo)"]
        Seller["Seller area (same Expo app, seller role)"]
        Admin["Admin / Ops (existing admin module, extended)"]
    end

    subgraph API["ASP.NET Core 10 API (existing SIGMA backend)"]
        Identity["Identity & Roles (reuse)"]
        Sellers["Sellers & KYC (new)"]
        Catalog["Catalog & Search (new)"]
        Cart["Cart & Checkout (new)"]
        Orders["Orders & Fulfilment (new)"]
        Payments["Payments & Ledger (new)"]
        Returns["Returns & Refunds (new)"]
        Reviews["Reviews & Ratings (new)"]
        Notify["Notifications (new)"]
        Media["Media (reuse)"]
        Moderation["Reports & Audit (reuse, extended)"]
        Flags["Feature flags & Sector config (new)"]
    end

    subgraph External
        PG["Payment gateway (Razorpay-class)"]
        Ship["Courier aggregator (Shiprocket-class)"]
        Msg["FCM push, SMS/WhatsApp provider, email"]
        CDN["S3 / ImageKit CDN"]
    end

    subgraph Data
        DB[("PostgreSQL (prod) / SQLite (dev)")]
        MQ["RabbitMQ (reuse for media + async jobs)"]
        Worker["Python media worker (reuse)"]
    end

    Buyer --> API
    Seller --> API
    Admin --> API
    API --> DB
    Media --> MQ --> Worker --> CDN
    Payments <--> PG
    Orders <--> Ship
    Notify --> Msg
```

### 11.3 SIGMA reuse matrix

| SIGMA component | Decision | Notes |
| :--- | :--- | :--- |
| ASP.NET Identity, JWT/bearer, OTP email, sessions, rate limiting | **Reuse** | Add phone-OTP login; add Seller role |
| `AccountType` (General/Creator/Business) | **Extend** | Add `Seller`; keep others for compatibility |
| `CompanyDetail`, `CompanyMember` | **Reuse as base for seller store** | Add GST/PAN/address/KYC status via new `SellerProfile` linked to it |
| Roles + `RolePermission`, admin/moderator module, `AuditLog` | **Reuse and extend** | New permissions: approve sellers, moderate products, refunds, settlements |
| `Report` entity | **Extend** | Add `Product`, `Seller`, `Order` targets |
| Media pipeline (S3/ImageKit, RabbitMQ, Python worker) | **Reuse** | Add product-image profile (square crops, thumbnails, WebP) |
| `Post`/`PostType.ProductShowcase` | **Do not use as catalogue** | Real `Product` model is required |
| `Course` price pattern | Reference only | Shows how SIGMA stores price; marketplace needs paise-based money model |
| Ejabberd XMPP chat | **Keep off for v1** | Heavy to operate; use simple order-scoped messages first |
| Feed, reels, stories, follow/connections, learning | **Hide behind feature flags** | Keep code and migrations intact |
| Comments | Not reused for reviews | Reviews need ratings, verified purchase, media, aggregates |
| Expo app shell, React Query, auth, ApiClient with refresh rotation | **Reuse** | New tab structure for marketplace |
| WatermelonDB offline chat | Not needed for v1 | Leave in place, unused |
| Aspire AppHost, OpenTelemetry, health checks, CI/CD, Bicep | **Reuse** | Add new health checks (provider reachability) |
| Secondary web app (`Panacee.Sigma.MobileApp`) | Not a priority | Don't invest unless needed for seller dashboard |

> **Verify first:** the SIGMA manual says a catalogue data model exists in the domain entities, but its entity table lists no Product/Cart/Order entities. The CLI agent's first task is to audit the real code and report what actually exists.

### 11.4 New data model (conceptual overview)

| Area | Entities (key fields) |
| :--- | :--- |
| **Sector config** | `Sector`, `Category` (tree: `ParentId`, `Slug`, `ReturnWindowDays`, `CommissionBps`), `AttributeDefinition` (per category: key, label, type, required, filterable, options), `Brand` |
| **Sellers** | `SellerProfile` (UserId, CompanyDetailId, StoreName, Slug, GSTIN, PAN, address, pickup addresses, KYC status, payout account **reference token only**, rating), `SellerKycDocument`, `SellerStatusHistory` |
| **Catalogue** | `Product` (SellerId, CategoryId, BrandId, Title, Description, Status, AttributesJson, Rating aggregates), `ProductVariant` (SKU, price & MRP in **paise**, weight/dimensions, HSN, GST rate, barcode), `ProductImage`, `InventoryItem`, `InventoryMovement` (ledger of stock changes), `StockReservation` |
| **Buyer** | `Address`, `Cart`, `CartItem`, `Wishlist`, `PetProfile` (later), `Coupon`, `CouponRedemption` |
| **Orders** | `Order`, `SubOrder`, `OrderItem`, `OrderStatusHistory`, `OrderMessage` (order-scoped chat) |
| **Payments** | `Payment`, `PaymentAttempt`, `WebhookEvent` (idempotency), `Refund`, `CodRemittance` |
| **Ledger** | `LedgerAccount`, `LedgerEntry`, `CommissionRule`, `Settlement`, `SettlementItem`, `Payout` |
| **Fulfilment** | `Shipment`, `ShipmentEvent`, `ReturnRequest`, `ReturnItem` |
| **Trust** | `Review`, `ReviewMedia`, `SellerRating`, `Report` (extended) |
| **Platform** | `FeatureFlag`, `NotificationTemplate`, `NotificationLog`, `DeviceToken`, `AnalyticsEvent` |

**Conventions:** money as integer paise (`long`), UTC timestamps, soft-delete only where needed, auditable entities inherit `BaseAuditableEntity`, state changes write to history tables, every external callback is idempotent.

### 11.5 API groups (new, following SIGMA's `EndpointGroupBase` pattern)

`/api/Sectors` · `/api/Categories` · `/api/Sellers` · `/api/SellerKyc` · `/api/Products` · `/api/Catalog` (public browse/search) · `/api/Inventory` · `/api/Cart` · `/api/Addresses` · `/api/Checkout` · `/api/Orders` · `/api/SellerOrders` · `/api/Payments` · `/api/Webhooks/*` · `/api/Shipments` · `/api/Returns` · `/api/Reviews` · `/api/Settlements` · `/api/Coupons` · `/api/Wishlist` · `/api/Notifications` · `/api/Admin/*` · `/api/FeatureFlags`

All responses keep SIGMA's envelope: `{ succeeded, data, message, errors }`.

### 11.6 Integrations

| Need | Preferred approach | Notes |
| :--- | :--- | :--- |
| Payments (UPI, cards, netbanking) | Razorpay-class gateway behind `IPaymentGateway` | Marketplace split/route product so we never hold seller funds improperly |
| COD handling | Via courier aggregator remittance | Track as receivable until confirmed |
| Shipping | Shiprocket-class aggregator behind `IShippingProvider` | Serviceability, rates, AWB, labels, pickup, tracking webhooks, NDR/RTO |
| Push | FCM via Expo | Device tokens table |
| SMS/WhatsApp | Provider behind `IMessagingService` | OTP, COD confirmation, order updates |
| Search | Postgres full-text + trigram first, behind `ISearchService` | Move to Meilisearch/OpenSearch if volume demands |
| Maps/pincode | Static India pincode table + courier serviceability API | Avoid paid maps at v1 |
| Analytics | Own `AnalyticsEvent` table first; dashboards in admin | Add a product-analytics tool later |

### 11.7 Security and privacy (baseline)
- Secrets only from environment/secret store; no keys in the repo.
- Never store card data; never store raw bank account numbers in our DB — keep provider tokens and last-4 only.
- Verify all webhook signatures; replay-safe via `WebhookEvent`.
- Authorization at handler level (MediatR `AuthorizationBehaviour`) plus ownership checks (sellers touch only their own products/orders).
- Rate limits on auth, OTP, checkout and search endpoints; abuse and fraud monitoring.
- PII minimisation, consent capture, data export/deletion path (DPDP Act readiness).
- Full audit trail for refunds, price changes, payouts and admin actions.

### 11.8 Future: ONDC
ONDC offers low-commission distribution (~3–5% per Razorpay's summary) and 500M+ cumulative transactions. After the pilot proves operations, add an **ONDC seller-side/buyer-side adapter** as a separate module. Do not block MVP on it.

### 11.9 Non-functional targets (initial)
- p95 API latency under 500 ms for catalogue/search endpoints (SIGMA already warns at 500 ms in `PerformanceBehaviour`).
- Product list screen interactive in under 2 s on a mid-range Android over 4G.
- Images served as WebP/thumbnails via CDN; lazy loading everywhere.
- Zero lost payments: reconciliation job compares gateway records with our DB daily.
- Back-ups daily, restore tested; uptime target 99.5% in pilot.

---

## 12. Compliance and legal checklist

> This is a planning checklist, **not legal advice**. Confirm each item with a Chartered Accountant and a lawyer before launch.

1. **Business entity, GST registration** for the platform; guidance for sellers on GST (GSTIN optional vs mandatory depends on turnover/state/inter-state rules).
2. **E-commerce operator tax obligations** — GST TCS and income-tax TDS on seller payments (e-commerce participants). Build fields and reports so these can be applied; confirm rates and filing with a CA.
3. **Invoicing** — GST-compliant invoice per SubOrder (seller invoice) and platform fee invoice.
4. **Consumer Protection (E-Commerce) Rules, 2020** — grievance officer details, seller details on listings, clear return/refund/cancellation policy, country-of-origin display, no misleading reviews.
5. **Legal Metrology** — packaged-commodity declarations (net quantity, MRP, manufacturer) on packaged goods listings.
6. **Category rules** — pet food/supplements claims, any regulated or prescription items (excluded in v1), live animals (excluded), wildlife-derived products (prohibited).
7. **Payments** — use an RBI-authorised gateway with marketplace settlement support; do not pool funds outside a compliant structure.
8. **Data protection** — DPDP Act, 2023: privacy notice, consent, purpose limitation, deletion/export.
9. **Platform policies** — Terms of Use, Seller Agreement, Privacy Policy, Refund & Return Policy, Prohibited Items Policy, Intermediary/grievance process.
10. **App-store readiness** — privacy policy URL, data-safety form, account deletion flow.

---

## 13. Go-to-market plan

### 13.1 Supply first
1. **Recruit 20–30 sellers** in the pilot city by direct visits: local pet shops, distributors, small brands, groomers selling retail.
2. Offer **assisted onboarding**: our team photographs and lists their top 30–50 SKUs for them.
3. Launch offer for first sellers: **reduced commission** for a fixed period and **weekly guaranteed settlements**.
4. Require KYC and quality checks from day one; early reputation matters more than seller count.

### 13.2 Validate before full build-out
- Run a **concierge test** (WhatsApp ordering with the seller list) to confirm buyers will order, learn the top SKUs, and measure repeat behaviour *while* the app is being built.

### 13.3 Demand
- Community channels: pet-owner groups, vets, groomers, trainers, pet-friendly cafes, local influencers.
- Referral (buyer gets credit, referrer gets credit) after first delivered order.
- Content: simple "what suits my pet" guides in Hindi + English.
- Local search and Play Store presence.

### 13.4 Retention
Refill reminders, subscribe-and-save, reorder button, loyalty credits, fast support.

### 13.5 Pilot success gates (to expand to a second city)
- ≥ 30% of buyers reorder within 60 days
- RTO under 12% (COD) / under 5% (prepaid)
- Seller on-time dispatch ≥ 90%
- Delivered-order rating ≥ 4.2/5
- Support tickets under 8% of orders
*(Targets are starting hypotheses — adjust with real data.)*

---

## 14. Metrics and KPIs

| Layer | Metric | Why |
| :--- | :--- | :--- |
| North star | **Repeat orders per active buyer per month** | Proves habit, not just acquisition |
| Growth | New buyers, installs → first order conversion, CAC, referral share | Efficiency |
| Marketplace health | Active sellers, listings per seller, % in-stock, search-to-purchase conversion | Supply quality |
| Fulfilment | Dispatch SLA, delivery time, NDR rate, RTO rate (COD vs prepaid) | Cost and trust |
| Quality | Rating, return rate, dispute rate, counterfeit reports | Trust |
| Money | GMV, AOV, take rate, contribution per order, settlement turnaround, refund rate | Viability |
| Tech | API p95, crash-free sessions, payment success rate, webhook failures | Reliability |

---

## 15. Delivery roadmap — five build phases

These map one-to-one to the CLI agent prompt. Each phase ends with a demo and a go/no-go review.

| Phase | Theme | Outcome you can demo | Exit criteria |
| :--- | :--- | :--- | :--- |
| **1** | Foundation: audit, feature flags, roles, seller onboarding, marketplace app shell | Seller signs up, admin approves, app shows marketplace navigation with social hidden | Build + tests green; seller approval works end-to-end |
| **2** | Catalogue & discovery | Seller lists products with images; buyer browses, searches, filters, opens product page | Product moderation, search, pincode check working |
| **3** | Cart, checkout, orders, payments | Buyer places prepaid and COD orders; seller receives and accepts | Webhooks verified; stock never oversells; invoices generated |
| **4** | Fulfilment, returns, money, reviews | Order ships, is tracked, delivered, returned/refunded; seller sees settlement; buyer reviews | Ledger balances; refunds idempotent; settlement run reproducible |
| **5** | Trust, growth, localisation, hardening, launch | Pet profile, reorder/subscribe, Hindi, analytics, load-tested, store-ready | Security review, E2E suite, runbook, go-live checklist signed |

**Recommended gate between phases:** product owner tests on a real phone, reviews the agent's report, runs the test suite, then approves the next phase.

---

## 16. Risks and mitigations

| Risk | Impact | Mitigation |
| :--- | :--- | :--- |
| **Cold start:** sellers without buyers, buyers without products | Failure to launch | One city, manual seller recruitment, concierge test, curated catalogue |
| **Thin margins** | Can't pay back acquisition | Keep CAC low (community), push AOV and repeat, control RTO |
| **High COD RTO** | Direct loss | COD confirmation, limits, risk score, prepaid nudges, pincode rules |
| **Counterfeit / quality problems** | Brand damage | Seller KYC, brand authorisation where needed, complaint-driven delisting |
| **Payment/regulatory mistakes** | Legal and financial | Compliant gateway, CA/lawyer review (section 12), ledger and audit trail |
| **SIGMA code is early-stage** (only ~12% of its own roadmap is fully done) | Hidden bugs | Phase 1 audit, baseline tests, fix before building on top |
| **Scope creep** (social features, chat, ONDC) | Delay | Non-goals list (4.6); flags keep legacy features dormant |
| **Operational overload** (returns, support) | Poor experience | Admin tooling in Phase 4, templates, SLAs, hire support early |
| **Infrastructure complexity** (RabbitMQ, XMPP, IIS) | Downtime | Keep Ejabberd off for v1; monitoring; documented runbook |
| **Single-provider dependency** (gateway/courier) | Outage | Provider interfaces (`IPaymentGateway`, `IShippingProvider`) allow swapping |

---

## 17. Decisions log and open questions

### 17.1 Decided
| # | Decision | Date |
| :--- | :--- | :--- |
| D1 | Vertical-first marketplace; pet care is the default launch sector (configurable) | 22 Nov 2026 |
| D2 | Build on SIGMA as additive modules; social features hidden by flags | 22 Nov 2026 |
| D3 | Money stored as integer paise; ledger-based accounting | 22 Nov 2026 |
| D4 | No live animals / prescription meds in v1 | 22 Nov 2026 |

### 17.2 Open — need an owner and a date
| # | Question | Owner | Due |
| :--- | :--- | :--- | :--- |
| Q1 | Confirm launch sector (pet care vs another) | | |
| Q2 | Pilot city/cluster | | |
| Q3 | Payment gateway and courier aggregator selection (fees, split/route support, COD remittance terms) | | |
| Q4 | Commission bands and settlement cycle | | |
| Q5 | Final app name, brand, logo | | |
| Q6 | Seller KYC depth (GST mandatory or optional for small sellers?) | | |
| Q7 | Hosting: stay on Windows IIS or move to Linux/containers/Azure? | | |
| Q8 | Team: who owns backend, mobile, ops, seller recruitment? | | |
| Q9 | Budget and timeline | | |

---

## 18. Glossary

- **GMV** — Gross Merchandise Value: total value of orders placed.
- **AOV** — Average Order Value.
- **Take rate** — platform revenue ÷ GMV.
- **COD** — Cash on delivery.
- **RTO** — Return to Origin: courier couldn't deliver and the parcel comes back.
- **NDR** — Non-Delivery Report: failed delivery attempt requiring action.
- **SubOrder** — the seller-specific part of a multi-seller order.
- **Paise** — 1/100 of a rupee; money stored as integers to avoid rounding errors.
- **SKU** — Stock-keeping unit (one sellable variant).
- **HSN** — Harmonised System code used for GST classification.
- **KYC** — Know Your Customer/Seller verification.
- **Ledger** — double-entry record of every money movement.
- **Feature flag** — switch that turns features on/off without code removal.
- **ONDC** — Open Network for Digital Commerce.

---

## Appendix A — Sector Configuration template (with Pet Care filled in)

A sector is defined by data, not code:

```yaml
sector: pet-care
displayName: { en: "Pet Care", hi: "पेट केयर" }
currency: INR
defaultReturnWindowDays: 7
cod:
  enabled: true
  maxOrderValuePaise: 300000        # ₹3,000 (tune with real data)
prohibited:
  - live animals
  - prescription medicines
  - wildlife-derived products
commonAttributes:
  - { key: petType,   label: "Pet type",   type: select,  required: true,  filterable: true,
      options: [Dog, Cat, Bird, Fish, Small animal] }
  - { key: lifeStage, label: "Life stage", type: select,  required: false, filterable: true,
      options: [Puppy/Kitten, Adult, Senior, All] }
  - { key: brand,     label: "Brand",      type: brand,   required: true,  filterable: true }
  - { key: weightG,   label: "Pack weight (g)", type: number, required: false, filterable: true }
categories:
  - slug: dog-food
    name: { en: "Dog Food", hi: "डॉग फूड" }
    returnWindowDays: 3             # food: damaged/wrong/expired only
    commissionBps: 900
    extraAttributes:
      - { key: breedSize,   label: "Breed size", type: select,
          options: [Toy, Small, Medium, Large, Giant], filterable: true }
      - { key: foodType,    label: "Food type", type: select,
          options: [Dry, Wet, Raw/Fresh, Treats], filterable: true }
      - { key: dietary,     label: "Dietary", type: multiselect,
          options: [Grain-free, Hypoallergenic, Weight control, Veg], filterable: true }
      - { key: expiryDate,  label: "Expiry date", type: date, required: true }
  - slug: cat-food
  - slug: treats-chews
  - slug: grooming
  - slug: toys
  - slug: beds-furniture
  - slug: collars-leashes-harnesses
  - slug: bowls-feeders
  - slug: litter-hygiene
  - slug: travel-carriers
  - slug: aquarium-supplies
policies:
  returns: "Food: damaged, wrong or expired items only. Accessories: 7-day return if unused."
  sellerSla: { acceptHours: 12, dispatchHours: 48 }
```

To move to another sector (e.g. 2W auto parts), create a new YAML with its own attributes (e.g. vehicle make/model/year for fitment), categories, policies and return rules, then seed it.

## Appendix B — Initial pet-care category tree

```
Dog         → Food · Treats & Chews · Toys · Grooming · Beds · Collars/Leashes/Harnesses · Bowls · Travel · Hygiene
Cat         → Food · Treats · Litter & Hygiene · Toys & Scratchers · Beds · Grooming · Travel
Birds       → Food · Cages & Accessories · Toys
Fish        → Food · Tanks & Filters · Decor · Water Care
Small pets  → Food · Cages · Bedding · Accessories
```

## Appendix C — Review rubric for each phase (use in the go/no-go gate)

1. Does the demo work on a real phone, not just a simulator?
2. Do automated tests pass, and are new features covered?
3. Are money, stock and status changes idempotent and audited?
4. Are secrets out of the repo, and is authorisation tested?
5. Is the legacy SIGMA behaviour still intact when flags are on?
6. Is the decisions log and this document updated?
7. Is there anything the agent assumed that the team should confirm?

---
*End of document. Keep it alive: every product or architecture decision gets recorded here.*
