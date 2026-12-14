# Product Backlog & Sprint 1 Board — MAHII.IN

**Board Columns:** `Backlog` | `To Do` | `In Progress` | `Code Review` | `Testing` | `Done` | `Blocked`

---

## Sprint 1 Goal
Establish the company-grade technical, architectural, and product foundation for **MAHII.IN**, including documentation, database modeling, design system, responsive homepage, core JWT/RBAC authentication API, and authenticated portal shells for all 4 core user groups.

### Sprint 1 Tasks & Kanban Status

| ID | User Story / Task | Priority | Points | Dependencies | Status |
| --- | --- | --- | --- | --- | --- |
| **S1-01** | Initialize Git & TypeScript monorepo (`apps/web`, `apps/api`, `packages/shared`, `.env.example`) | P0 | 2 | None | Done |
| **S1-02** | Author Company Docs (`PRD`, `SYSTEM_ARCHITECTURE`, `DATABASE_SCHEMA`, `SECURITY_POLICY`, etc.) | P0 | 5 | S1-01 | Done |
| **S1-03** | Build `@mahii/shared` enums & Indian formatters (`formatINR`, `formatIndianDate`, `+91`) | P0 | 2 | S1-01 | Done |
| **S1-04** | Define UI Sitemap & MAHII.IN Design System (`#FF6B35`, `#101828`, Light/Dark tokens) | P0 | 5 | S1-02 | Done |
| **S1-05** | Build Express `/api/v1` foundation (Helmet, CORS, Rate Limit, Zod, Error handler, Health) | P0 | 3 | S1-03 | Done |
| **S1-06** | Create core Mongoose models (`User`, `Shop`, `Product`, `AuditLog`) with paise & indexes | P0 | 5 | S1-05 | Done |
| **S1-07** | Implement core Auth API (`register`, `login`, `me`, `refresh`) + scrypt + JWT + RBAC | P0 | 5 | S1-06 | Done |
| **S1-08** | Implement responsive Public Homepage (`/`), `/explore`, `/login`, `/register`, `robots.txt`, `sitemap.xml` | P0 | 8 | S1-04, S1-07 | Done |
| **S1-09** | Build role-scoped Portal Shells (`/customer`, `/partner`, `/delivery`, `/admin`) | P0 | 5 | S1-08 | Done |
| **S1-10** | Write & pass automated Vitest unit + API auth integration tests | P0 | 5 | S1-07 | Done |
| **S1-11** | Connect live MongoDB Atlas cluster & founder OAuth/SMS/Razorpay credentials | P1 | 2 | Founder input | Blocked (Awaiting Founder Env) |

---

## Prioritized Product Backlog (Sprints 2–8)

### Sprint 2 — Customer Marketplace (P0/P1)
- **S2-01 (P0):** Google OAuth & Indian Mobile OTP integration (real provider keys).
- **S2-02 (P0):** Location selector + 2dsphere nearby shop query API (`/api/v1/shops`).
- **S2-03 (P0):** Category landing pages (`/restaurants`, `/mess-tiffin`, `/hotels`, `/bakeries-sweets`).
- **S2-04 (P0):** Shop detail page (`/shops/[slug]`) with Veg/Non-Veg/Jain/Vegan filters.
- **S2-05 (P1):** Customer saved addresses CRUD (`/api/v1/users/addresses`).

### Sprint 3 — Orders & Checkout (P0)
- **S3-01 (P0):** Server-validated Cart & Checkout calculation in integer paise.
- **S3-02 (P0):** Razorpay order creation, HMAC signature verification & webhook listener.
- **S3-03 (P0):** Order lifecycle state machine + Socket.IO real-time updates + COD toggle.
- **S3-04 (P1):** Cancellation & refund request rules.

### Sprint 4 — Business Partner Operations (P0/P1)
- **S4-01 (P0):** Partner onboarding form + FSSAI/GST document upload (`pending_review` gate).
- **S4-02 (P0):** Menu, product, pricing, and instant sold-out toggle CRUD.
- **S4-03 (P0):** Partner incoming order queue (Accept / Reject / Preparing / Ready).
- **S4-04 (P1):** Sales analytics dashboard (Recharts) & payout statement view.

### Sprint 5 — Delivery & Company Admin (P0)
- **S5-01 (P0):** Delivery partner onboarding, KYC status, availability toggle.
- **S5-02 (P0):** Admin manual delivery assignment & status progression API.
- **S5-03 (P0):** Admin Partner Approval workflow + immutable `AuditLog` recording.
- **S5-04 (P0):** Dynamic `platform_settings` (commission bps, delivery fee, pilot city toggles).

### Sprint 6 — Engagement, Support & Marketing (P1)
- **S6-01 (P1):** Photo-only Food Feed (upload, like, comment, follow, report, moderation).
- **S6-02 (P1):** Verified Order Reviews & Ratings.
- **S6-03 (P1):** Support Ticket Portal (Customer/Partner/Delivery disputes & internal notes).
- **S6-04 (P2):** Coupons, homepage banners, and featured shop slots.

### Sprint 7–8 — QA, Security & Pilot Launch (P0)
- **S7-01 (P0):** Playwright E2E suite & OWASP/RBAC security audit.
- **S8-01 (P0):** Production deployment (`mahii.in` SSL/DNS), Sentry monitoring, Atlas backups, pilot onboarding.

---

## Feature Epic: Walk-In Dine-In Guest Ordering & Mobile Owner Approval Flow (Implemented)

**Sprint Goal:** Enable customers on `mahii.in` to search their favourite hotel, view its exact location & map directions, open the hotel page to view the menu **first**, select dishes with counts/prices/table number/other requirements under a single person's name (**without registration**), view a loading modal followed by live **"Shop Owner Approval is Pending"** -> **"Approved"** -> **"Completed"** tracking, and manage every entry from a **simple, mobile-friendly Shop Owner Dashboard**.

| ID | User Story / Task | Priority | Points | Acceptance Criteria | Status |
| --- | --- | --- | --- | --- | --- |
| **US-DINE-01** | Search Hotel & View Location on `mahii.in` | P0 | 3 | Search filters hotels on `/` & `/hotels`; each card shows full street/area/city/pincode location and clickable Google Maps directions link. | Done |
| **US-DINE-02** | `DineInRequest` Schema & Shared Status Enum | P0 | 5 | `DineInRequestStatus` (`pending_approval`, `approved`, `completed`, `rejected`) in `@mahii/shared` and `DineInRequestModel` in `@mahii/database` supporting guest orders without `User` registration. | Done |
| **US-DINE-03** | Guest Order Submission & Live Status Polling APIs | P0 | 5 | `POST /api/v1/dine-in-requests` computes integer-paise totals server-side and returns `trackingToken`; `GET /api/v1/dine-in-requests/track/:requestRef` returns live owner decision. | Done |
| **US-DINE-04** | Menu-First Hotel Page & Loading / Pending / Approved UI | P0 | 8 | `/hotels/[slug]` displays Hotel Menu first, dish quantity steppers, live dish count & total price, table number selector/input, single-person name (no registration), special requirements, loading modal on Book click, and auto-polling status tracker. | Done |
| **US-DINE-05** | Mobile-Friendly Shop Owner Live Counter Dashboard | P0 | 8 | `/partner` opens to `Live Table Orders` with 5s auto-sync, filter pills, complete customer/dish/table/requirement cards, and one-tap mobile `Approve`, `Complete Order`, and `Reject` buttons. | Done |
| **US-DINE-06** | Automated Tests & Agile Documentation | P0 | 3 | Vitest schema + Supertest API tests added and passing alongside `build` and `lint`. | Done |
| **US-MOM-01** | Left Sidebar Cleanup & Mahii Moment Instagram Feed | P0 | 5 | Left sidebar limited to `Home`, `Explore`, `Mahii Moment`, `About`, `Contact Us`; signed-in users can upload photos, like, and comment (no follow) on `/moments` and Homepage (`/`). | Done |
