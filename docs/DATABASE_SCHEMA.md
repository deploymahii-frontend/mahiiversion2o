# Database Schema Design — MAHII.IN (MongoDB + Mongoose)

## 1. Design Principles
- **Monetary Values:** Stored strictly as **integer paise** (`totalPaise: Number`) to eliminate floating-point rounding bugs.
- **Sensitive Data Exclusion:** Never store card numbers, CVVs, or payment gateway secrets.
- **Timestamps & Soft Deletion:** All core collections include `createdAt`, `updatedAt`, and `deletedAt` (nullable) where soft deletion preserves order/audit integrity.
- **Multi-Tenant Isolation:** Every business-owned record carries `shopId` / `ownerUserId` indexed for strict server-side ownership checks.

## 2. Core Collections (29 Domain Models)

### Identity & Access
1. **`users`**: `_id`, `fullName`, `email` (unique sparse), `phone` (`+91XXXXXXXXXX`, unique sparse), `passwordHash`, `role` (`customer`, `business_partner`, `delivery_partner`, `support_agent`, `admin`, `super_admin`), `authProviders` (`local`, `google`, `phone_otp`), `googleId`, `isEmailVerified`, `isPhoneVerified`, `isActive`, `city`, `lastLoginAt`, `deletedAt`.
2. **`roles`**: `_id`, `key` (unique), `name`, `description`, `isSystem`.
3. **`permissions`**: `_id`, `roleKey`, `resource`, `actions` (`read`, `create`, `update`, `delete`, `approve`).
4. **`addresses`**: `_id`, `userId` (idx), `label` (`Home`, `Hostel`, `Work`, `Other`), `recipientName`, `phone`, `line1`, `line2`, `landmark`, `area`, `city`, `state`, `pincode`, `geo` (`Point` 2dsphere index), `isDefault`.

### Business Partners & Catalog
5. **`shops`**: `_id`, `ownerUserId` (idx), `name`, `slug` (unique), `category` (`BusinessCategory`), `description`, `phone`, `email`, `address`, `geo` (`Point` 2dsphere), `operatingHours` (weekly schedule), `fulfillmentModes` (`delivery`, `takeaway`, `dine_in`), `verificationStatus` (`draft`, `pending_review`, `approved`, `rejected`, `suspended`), `isOpenNow`, `isFeatured`, `ratingAvg`, `ratingCount`, `logoUrl`, `coverUrl`, `fssaiNumber`, `gstNumber`, `commissionRateBps`, `deletedAt`.
6. **`shop_documents`**: `_id`, `shopId` (idx), `docType` (`fssai`, `gst`, `pan`, `shop_act`, `bank_proof`), `documentNumber`, `fileUrl`, `status` (`pending`, `verified`, `rejected`), `reviewedBy`, `reviewedAt`, `rejectionReason`.
7. **`food_categories`**: `_id`, `name`, `slug` (unique), `icon`, `sortOrder`, `isActive`.
8. **`products`**: `_id`, `shopId` (idx), `categoryId` (idx), `name`, `description`, `dietaryType` (`veg`, `non_veg`, `jain`, `vegan`), `pricePaise` (int >= 0), `discountPricePaise`, `imageUrl`, `isAvailable`, `isSoldOut`, `prepTimeMinutes`, `tags`, `deletedAt`.
9. **`menus`**: `_id`, `shopId` (idx), `title` (e.g., `Today's Lunch Tiffin`), `menuType` (`regular`, `daily_mess`, `breakfast`, `lunch`, `dinner`), `validDate`, `items` (`[{ productId, customNote }]`), `isActive`.
10. **`inventory`**: `_id`, `shopId` (idx), `productId` (unique idx), `trackStock`, `stockQty`, `lowStockThreshold`, `updatedAt`.

### Ordering, Payments & Financials
11. **`carts`**: `_id`, `userId` (unique idx), `shopId`, `items` (`[{ productId, qty, note }]`), `couponCode`, `updatedAt`.
12. **`orders`**: `_id`, `orderNumber` (unique idx, e.g., `MH-2026-000123`), `customerId` (idx), `shopId` (idx), `fulfillmentType`, `deliveryAddressSnapshot`, `subtotalPaise`, `discountPaise`, `deliveryFeePaise`, `taxPaise`, `commissionPaise`, `totalPaise`, `paymentMethod` (`razorpay`, `cod`), `paymentStatus` (`pending`, `paid`, `failed`, `refunded`), `status` (`OrderStatus`), `statusHistory` (`[{ status, changedBy, at, note }]`), `cancellationReason`.
13. **`order_items`**: `_id`, `orderId` (idx), `productId`, `nameSnapshot`, `dietaryType`, `unitPricePaise`, `quantity`, `lineTotalPaise`.
14. **`payments`**: `_id`, `orderId` (idx), `customerId`, `provider` (`razorpay`, `cod`), `providerOrderId` (idx), `providerPaymentId`, `amountPaise`, `currency` (`INR`), `status` (`created`, `authorized`, `captured`, `failed`), `signatureVerified`, `rawWebhookEventId`.
15. **`refunds`**: `_id`, `orderId` (idx), `paymentId`, `requestedBy`, `approvedBy`, `amountPaise`, `reason`, `status` (`requested`, `approved`, `processing`, `completed`, `rejected`), `providerRefundId`.
16. **`commissions`**: `_id`, `orderId` (unique idx), `shopId` (idx), `grossAmountPaise`, `rateBps`, `commissionPaise`, `netShopAmountPaise`, `settledInPayoutId`.
17. **`subscriptions`**: `_id`, `shopId` (idx), `planCode`, `billingCycle` (`monthly`, `annual`), `amountPaise`, `status` (`active`, `expired`, `cancelled`), `startsAt`, `endsAt`.
18. **`payouts`**: `_id`, `recipientType` (`shop`, `delivery_partner`), `recipientId` (idx), `periodStart`, `periodEnd`, `grossPaise`, `deductionsPaise`, `netPayoutPaise`, `status` (`pending`, `processing`, `paid`, `failed`), `referenceUtr`.

### Delivery Operations
19. **`delivery_partners`**: `_id`, `userId` (unique idx), `city`, `vehicleType` (`bike`, `scooter`, `cycle`), `vehicleNumber`, `licenseNumber`, `kycStatus` (`pending`, `verified`, `rejected`), `isOnline`, `currentGeo` (`Point`), `totalDeliveries`, `deletedAt`.
20. **`delivery_assignments`**: `_id`, `orderId` (unique idx), `deliveryPartnerId` (idx), `assignedByAdminId`, `status` (`assigned`, `accepted`, `picked_up`, `delivered`, `rejected`), `earningPaise`, `pickedUpAt`, `deliveredAt`.

### Social Food Feed, Reviews & Notifications
21. **`reviews`**: `_id`, `orderId` (unique idx), `customerId` (idx), `shopId` (idx), `rating` (1–5), `comment`, `isModerated`, `isHidden`.
22. **`posts`**: `_id`, `shopId` (idx), `authorUserId`, `caption`, `imageUrl`, `taggedProductIds`, `likesCount`, `commentsCount`, `moderationStatus` (`active`, `flagged`, `removed`). *(Photo-only in v1).*
23. **`comments`**: `_id`, `postId` (idx), `userId`, `body`, `moderationStatus`.
24. **`likes`**: `_id`, `postId`, `userId` (compound unique `(postId, userId)`).
25. **`follows`**: `_id`, `followerUserId`, `shopId` (compound unique `(followerUserId, shopId)`).
26. **`notifications`**: `_id`, `userId` (idx), `channel` (`in_app`, `email`, `sms`), `title`, `body`, `actionUrl`, `isRead`, `createdAt`.

### Support, Marketing & Governance
27. **`coupons`**: `_id`, `code` (unique uppercase), `scope` (`platform`, `shop`), `shopId`, `discountType` (`flat_paise`, `percent`), `discountValue`, `minOrderPaise`, `maxDiscountPaise`, `validFrom`, `validTo`, `usageLimit`, `usedCount`, `isActive`.
28. **`support_tickets`**: `_id`, `ticketNumber` (unique), `createdByUserId` (idx), `category` (`order`, `payment`, `partner`, `delivery`, `account`), `priority` (`low`, `medium`, `high`, `urgent`), `status` (`open`, `in_progress`, `resolved`, `closed`), `assignedToUserId`, `relatedOrderId`, `subject`, `messages` (`[{ senderId, body, isInternalNote, at }]`).
29. **`advertisements`**, **`audit_logs`**, **`platform_settings`**:
    - `advertisements`: Homepage banners, featured shop slots, date bounds, clicks/impressions.
    - `audit_logs`: Immutable actor ID, role, action, target entity/ID, IP, before/after summary, timestamp.
    - `platform_settings`: Singleton/keyed configuration for pilot cities, default commission bps, delivery fee rules, active business categories, and maintenance flags.

## 3. Sprint 1 Implemented Models
In `database/src/models/`, Sprint 1 establishes the concrete Mongoose schemas for `User`, `Shop`, `Product`, and `AuditLog` (with remaining models scheduled in Sprints 2–6).
