# Product Requirements Document (PRD) — MAHII.IN

## 1. Product Scope
MAHII.IN is a multi-portal food-commerce platform comprising a public discovery website and six operational modules:
1. **Public Website**
2. **Customer Portal**
3. **Business Partner Portal**
4. **Delivery Partner Portal**
5. **Company Admin Portal**
6. **Support & Marketing Modules**

## 2. User Personas & Access Boundaries
- **Guest / Visitor:** Browse public homepage, food categories, city/area discovery, shop profiles, food photo feed, and partner onboarding info.
- **Customer (`customer`):** Authenticated via Email/Password, Google OAuth, or Indian Mobile OTP. Manages saved addresses, cart, orders, favourites, reviews, and support tickets. Can access only own account and orders.
- **Business Partner (`business_partner`):** Manages own shop(s) only. Newly registered businesses remain in `pending_review` until approved by Admin.
- **Delivery Partner (`delivery_partner`):** Views only deliveries assigned to them and strictly necessary pickup/drop details.
- **Support Agent (`support_agent`):** Handles customer/partner/delivery tickets with resolution logs.
- **Admin / Super Admin (`admin`, `super_admin`):** Platform governance, partner approvals, commission/policy settings, moderation, refunds, and immutable audit logs.

## 3. Functional Requirements by Module

### 3.1 Public Company Website
- Homepage with navigation, location selector, search bar, category grid (Restaurants, Mess & Tiffin, Hotels, Bakeries & Sweets, Street Food, Cafes, Cloud Kitchens), how-it-works, partner callouts, trust/safety section, and company footer.
- Dedicated pages: About, Explore Food, category landings, Shop Details, Food Photo Feed (photo-only; no video/reels in v1), Partner recruitment pages, Contact, Help/FAQ, and Legal Policies.
- **Integrity Rule:** No fabricated ratings, fake shop counts, or fake testimonials. Development sample data must be clearly labelled.

### 3.2 Customer Portal
- Registration/login (Email+Password in Sprint 1; Google OAuth + Indian Mobile OTP adapter in Sprint 2).
- Location & multiple saved addresses.
- Discovery filters: price, rating, distance, dietary label (`Veg`, `Non-Veg`, `Jain`, `Vegan`), availability.
- Cart & checkout supporting Delivery, Takeaway, and Dine-In (per shop capability).
- Server-calculated pricing, taxes, discounts, and Razorpay verification (plus COD when enabled by shop).
- Live order status notifications via Socket.IO, order history, favourites, reviews, and ticketed support.

### 3.3 Business Partner Portal
- Multi-step onboarding: owner info, shop details, category, map coordinates, operating hours, FSSAI/GST info, logo/cover upload.
- Admin verification gate before public listing.
- Product & daily menu management (crucial for Mess/Tiffin services), stock/sold-out toggles, dietary tags.
- Order queue (accept/reject/status transitions), coupons, food photo publishing, sales/revenue charts, and payout statements.

### 3.4 Delivery Partner Portal
- Registration + ID/vehicle document verification workflow.
- Online/offline availability toggle.
- Assigned delivery queue (initially manual admin assignment), pickup/delivery confirmation, history, earnings, and issue reporting.

### 3.5 Admin, Support & Marketing Portals
- Executive KPI dashboard (customers, partners, pending approvals, active shops, GMV, revenue, pending payouts, complaints).
- Configurable `platform_settings` (service areas, commissions, fees, categories) — zero hardcoded commercial rules.
- Ticket management (ticket ID, priority, status, assignee, internal notes).
- Homepage banners, featured shops, campaigns, and moderation queues for reviews and food photos.

## 4. Non-Functional Requirements
- **Monetary Precision:** All currency stored in integer paise (`100 paise = ₹1`).
- **Performance:** Responsive mobile-first UI, paginated APIs, indexed MongoDB queries.
- **Security:** Password hashing (scrypt/Argon2), short-lived JWT access tokens + refresh tokens, strict RBAC, rate limiting, signature-verified webhooks, and audit trails.
- **Accessibility & UX:** Light/dark mode, accessible forms, loading/empty/error states, confirmation dialogs.
