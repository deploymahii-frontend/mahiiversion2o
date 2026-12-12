# Security & Trust Policy — MAHII.IN

## 1. Authentication & Passwords
- Passwords hashed with Node `crypto.scrypt` using per-user 16-byte random salt and constant-time `timingSafeEqual` verification.
- JWT access tokens (`15m` default) and refresh tokens (`7d` default) signed with distinct secrets.
- OTP codes expire within `300s` with strict retry limits (`OTP_MAX_ATTEMPTS=5`) and per-IP/phone rate limiting.

## 2. Authorization & Multi-Tenant Data Isolation
- Every protected endpoint enforces `requireAuth` + `requireRole(...)`.
- **Customers** can read/modify only their own profile, addresses, cart, and orders.
- **Business Partners** can access only shops and orders belonging to their `ownerUserId`. Newly registered shops start in `pending_review` and cannot appear publicly until Admin approval.
- **Delivery Partners** see only deliveries assigned to them and strictly required pickup/drop fields.
- **Admins** have role-scoped permissions and every sensitive action writes an immutable entry to `audit_logs`.

## 3. Financial & Payment Integrity
- All monetary totals, taxes, discounts, and commissions are computed server-side in integer paise.
- Frontend payment confirmation callbacks never mark an order `paid` alone; Razorpay `order_id`, `payment_id`, and `signature` (HMAC-SHA256) + webhook signatures must verify server-side.
- Card credentials are never collected or stored by MAHII.IN.

## 4. Application Hardening
- Helmet security headers, strict CORS origin allowlist, express-rate-limit on auth/OTP/payment routes, Zod schema validation on all inputs, and structured logging that redacts passwords, tokens, and secrets.
