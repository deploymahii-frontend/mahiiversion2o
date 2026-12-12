# API Documentation — MAHII.IN (`/api/v1`)

## 1. Conventions
- **Base URL:** `/api/v1`
- **Format:** JSON (`application/json`)
- **Authentication:** `Authorization: Bearer <accessToken>`
- **Response Envelope:**
  ```json
  {
    "success": true,
    "message": "Human readable summary",
    "data": {},
    "meta": { "page": 1, "limit": 20, "total": 100 }
  }
  ```
- **Error Envelope:**
  ```json
  {
    "success": false,
    "message": "Validation failed",
    "error": { "code": "VALIDATION_ERROR", "details": [] }
  }
  ```

## 2. Planned Route Map
- `/api/v1/health` — Service & DB health check *(Implemented in Sprint 1)*
- `/api/v1/auth` — Register, login, refresh, logout, `/me`, OTP & Google OAuth *(Core auth implemented in Sprint 1)*
- `/api/v1/users` — Profile & saved addresses
- `/api/v1/shops` — Public discovery & shop details
- `/api/v1/products`, `/api/v1/categories`, `/api/v1/menus`, `/api/v1/inventory`
- `/api/v1/cart`, `/api/v1/orders`, `/api/v1/payments`, `/api/v1/refunds`
- `/api/v1/delivery` — Delivery partner assignments & status
- `/api/v1/reviews`, `/api/v1/posts`, `/api/v1/comments`, `/api/v1/notifications`
- `/api/v1/partners` — Partner onboarding, shop management, payouts
- `/api/v1/admin`, `/api/v1/analytics`, `/api/v1/support`, `/api/v1/promotions`, `/api/v1/subscriptions`

## 3. Sprint 1 Active Endpoints

### `GET /api/v1/health`
Returns API status, environment, uptime, and MongoDB connection state.

### `POST /api/v1/auth/register`
Registers a new user (`customer`, `business_partner`, or `delivery_partner`). Admin accounts cannot be self-registered.
- **Body:** `{ fullName, email?, phone?, password, role?, city? }`
- **Responses:** `201 Created` with `{ user, tokens: { accessToken, refreshToken } }` | `400` Validation Error | `409` Duplicate Email/Phone.

### `POST /api/v1/auth/login`
Authenticates via email or normalized `+91` phone + password.
- **Body:** `{ identifier, password }`
- **Responses:** `200 OK` | `401 Unauthorized`.

### `GET /api/v1/auth/me`
Protected endpoint requiring valid Bearer JWT. Returns current authenticated user summary.

### `POST /api/v1/auth/otp/request` *(Safe Adapter Interface)*
Returns `503` when `SMS_PROVIDER` is unconfigured in production, or an explicitly labelled dev-mode response in `development`.
