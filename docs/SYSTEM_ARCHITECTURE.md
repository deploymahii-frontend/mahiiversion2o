# System Architecture — MAHII.IN

## 1. Architectural Style: Modular Monolith
MAHII.IN adopts a **modular monolith** in the backend paired with a **Next.js App Router** frontend inside a TypeScript monorepo. Microservices are intentionally avoided during the initial 16-week build to maximize velocity, transactional consistency, and operational simplicity while maintaining strict module boundaries.

```text
+-------------------------------------------------------------------+
|                     Frontend (apps/web)                           |
|  Next.js 15 (App Router) · React · TypeScript · Tailwind CSS      |
|  Public Site | Customer | Business Partner | Delivery | Admin     |
+---------------------------------+---------------------------------+
                                  | HTTPS / REST (/api/v1) + Socket.IO
+---------------------------------v---------------------------------+
|                    Backend API (apps/api)                         |
|  Express.js · TypeScript · Zod · JWT/RBAC · Helmet · RateLimit    |
|                                                                   |
|  [Auth] [Users] [Shops] [Catalog] [Cart/Orders] [Payments]        |
|  [Delivery] [Feed/Reviews] [Support] [Marketing] [Admin/Audit]    |
+----------------+--------------------------------+-----------------+
                 |                                |
     +-----------v-----------+        +-----------v-----------+
     |  MongoDB Atlas (29    |        |  External Adapters    |
     |  normalized models)   |        |  Razorpay | Cloudinary|
     +-----------------------+        |  Google OAuth/Maps|SMS|
                                      +-----------------------+
```

## 2. Workspace Layout
- `frontend/`: Next.js App Router application organized with route groups for public discovery, auth, and role-scoped portals (`/customer`, `/partner`, `/delivery`, `/admin`).
- `backend/`: Express.js REST API organized by domain modules (`src/modules/<domain>/`) plus cross-cutting `src/middleware/`, `src/config/`, and `src/integrations/`.
- `database/`: Dedicated MongoDB connection lifecycle, Mongoose domain schemas (`src/models/`), schema tests, and development-only sample seed scripts (`src/seed/`).
- `shared/`: Canonical domain enums, API response contracts, and Indian localization formatters (`formatINR`, `formatIndianDate`, `normalizeIndianPhone`) shared across frontend, backend, and database.

## 3. External Integration Strategy (Adapter Pattern)
Every external service sits behind a typed interface in `apps/api/src/integrations/`:
- **SMS OTP Provider:** `SmsOtpProvider` (`MockSmsProvider` in dev; MSG91/Twilio adapter for production).
- **Payment Gateway:** `PaymentProvider` (Razorpay order creation, HMAC signature verification, webhook handler — never trust client payment status).
- **Media Storage:** `MediaStorageProvider` (Cloudinary signed upload URLs & image optimization).
- **Maps & Geocoding:** `LocationService` (Google Maps Platform).

If credentials are absent in `.env`, the API refuses to pretend live execution occurred and either uses an explicitly labelled development adapter or returns a `503 Integration Not Configured` error.

## 4. Real-Time Communication
Socket.IO namespaces/rooms (to be enabled in Sprint 3/5) authenticate via JWT handshake and scope updates to:
- `order:<orderId>` (customer + owning shop + assigned delivery partner)
- `shop:<shopId>` (live incoming order alerts for shop owners)
- `delivery:<partnerId>` (new assignment alerts)
