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

---

## 4. Walk-In Dine-In Table Orders & Owner Approvals

### `POST /api/v1/dine-in-requests` *(Public / Guest-Friendly — No Registration Required)*
Creates a table food order & approval request for a guest seated at an approved hotel.
- **Body:** `{ shopId, customerName, customerPhone?, tableNumber, specialRequirements?, items: [{ productId, quantity }] }`
- **Behavior:** Validates product availability and computes `totalDishCount` & `totalPaise` strictly on the server.
- **Responses:** `201 Created` with `{ request: { requestRef, trackingToken, status: 'pending_approval', ... }, shop }`.

### `GET /api/v1/dine-in-requests/track/:requestRef?token=<trackingToken>`
Polls the live owner approval status (`pending_approval` -> `approved` -> `completed` / `rejected`).

### `GET /api/v1/partners/shops/:shopId/dine-in-requests` *(Partner Auth Required)*
Returns all walk-in customer table order entries and status counts (`pendingApproval`, `approved`, `completed`, `rejected`).

### `PATCH /api/v1/partners/shops/:shopId/dine-in-requests/:requestId` *(Partner Auth Required)*
- **Body:** `{ action: 'approve' | 'complete' | 'reject', rejectionReason? }`
- **Behavior:** Transitions `pending_approval` -> `approved` -> `completed` (or `rejected`), immediately reflected on the customer's live tracking screen.

---

## 5. Mahii Moment (Photo Upload, Like & Comment Feed — No Follow)

### `GET /api/v1/moments?limit=20`
Public endpoint returning newest Mahii Moments for `/moments` and Homepage showcase.

### `POST /api/v1/moments` *(Auth Required)*
- **Body:** `{ imageUrl, caption, locationTag? }` (`imageUrl` accepts validated JPEG/PNG/WebP base64 data URLs or `https://` URLs).

### `POST /api/v1/moments/:momentId/like` *(Auth Required)*
Toggles the signed-in user's like on a Mahii Moment.

### `POST /api/v1/moments/:momentId/comments` *(Auth Required)*
- **Body:** `{ text }` — appends a comment to the Mahii Moment.

### `DELETE /api/v1/moments/:momentId` *(Author or Admin Auth Required)*
Deletes the user's own Mahii Moment.
