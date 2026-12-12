# Security Specification: Artisanal Pet Treats Pre-Order System

## 1. Data Invariants
1. **PII Isolation**: Customer orders (`/orders/{orderId}`) contain PII (`customerName`, `phone`, `lineName`, `store711Info`). Guests may ONLY `create` a new order; guests CANNOT `get`, `list`, `update`, or `delete` any order. Only verified admin (`isAdmin()`) can read, list, update, or delete orders.
2. **Server-Authoritative Pricing & Discount Integrity**: Every created order MUST satisfy:
   - `totalPacks == chicken_jerky + chicken_sweetpotato + dried_anchovies + chicken_pumpkin` (between 1 and 100)
   - `subtotal == totalPacks * 80`
   - `comboDiscount == ((totalPacks - (totalPacks % 2)) / 2) * 10`
   - `shippingFee == 0` when `pickupMethod == 'makung_pickup'`, else `storeConfig/main.shippingFee711`
   - `totalAmount == subtotal - comboDiscount + shippingFee`
3. **Atomic Batch Capacity Enforcement**:
   - Guests cannot create an order when `storeConfig/main.isAcceptingOrders == false`.
   - Guests cannot create an order whose `totalRawGrams` pushes `batchUsedGrams` past `batchMaxGrams`.
   - Every guest order creation checks live `storeConfig/main` (`isAcceptingOrders`, `rawUsage`, `stockCounts`, `shippingFee711`, and `batchUsedGrams + totalRawGrams <= batchMaxGrams`), while guest updates to `storeConfig/main` are strictly constrained by `guestAtomicConfigUpdate` to monotonic capacity increments and stock deductions tied to a fresh order ID.
4. **Initial Status & Timestamp Integrity**:
   - Newly created orders MUST have `status == 'pending_payment'`, `manufactureDate == ''`, `createdAt == request.time`, and `updatedAt == request.time`.
5. **Payment/Pickup Coupling**:
   - `cash_on_pickup` is ONLY valid when `pickupMethod == 'makung_pickup'`.
   - `store711Info` MUST be non-empty when `pickupMethod == '711_myship'`.
6. **Verified Admin Only**:
   - Admin checks strictly enforce `request.auth != null && request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Order List Scraping**: Unauthenticated `list` on `/orders` -> `PERMISSION_DENIED`.
2. **Non-Admin Authenticated Order Read**: Signed-in user with non-admin email attempts `get` on `/orders/{orderId}` -> `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof**: Signed-in user with `email == adminEmail` but `email_verified == false` attempts `update` on `/storeConfig/main` -> `PERMISSION_DENIED`.
4. **Price Tampering on Order Create**: Guest submits order with `totalPacks: 4`, `totalAmount: 10` -> `PERMISSION_DENIED`.
5. **Discount Tampering on Order Create**: Guest submits order with `totalPacks: 1`, `comboDiscount: 10` -> `PERMISSION_DENIED`.
6. **Status Shortcutting on Order Create**: Guest submits order with `status: 'baking'` or `'completed'` -> `PERMISSION_DENIED`.
7. **Capacity Bypass (No Atomic Config Update)**: Guest creates `/orders/{id}` without atomically updating `/storeConfig/main.batchUsedGrams` -> `PERMISSION_DENIED`.
8. **Batch Capacity Reset Attack**: Guest updates `/storeConfig/main` directly to set `batchUsedGrams: 0` or `isAcceptingOrders: true` -> `PERMISSION_DENIED`.
9. **Closed Store Order Injection**: Guest attempts to create `/orders/{id}` while `storeConfig/main.isAcceptingOrders == false` -> `PERMISSION_DENIED`.
10. **Cash-on-Pickup with 7-11 Delivery**: Guest submits `pickupMethod: '711_myship'` with `paymentMethod: 'cash_on_pickup'` -> `PERMISSION_DENIED`.
11. **Shadow / Ghost Field Injection**: Guest includes extra key `isAdminApproved: true` in `/orders/{id}` -> `PERMISSION_DENIED`.
12. **Resource Poisoning via Oversized ID or String**: Guest uses a 200-char `orderId` or 2KB `notes` string -> `PERMISSION_DENIED`.
