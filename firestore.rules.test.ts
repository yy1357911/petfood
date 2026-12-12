/**
 * Adversarial Security Test Specification ("Dirty Dozen" Payloads)
 * Verifies data invariants and expected PERMISSION_DENIED conditions
 * against firestore.rules.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'list' | 'get' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid?: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  reason: string;
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Order List Scraping',
    operation: 'list',
    path: '/orders',
    auth: null,
    expectedResult: 'PERMISSION_DENIED',
    reason: 'Orders contain customer PII; guests cannot list orders.',
  },
  {
    id: 2,
    name: 'Non-Admin Authenticated Order Read',
    operation: 'get',
    path: '/orders/order_123',
    auth: { uid: 'user_abc', email: 'stranger@example.com', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
    reason: 'Only verified ADMIN_EMAIL or /admins/{uid} may read orders.',
  },
  {
    id: 3,
    name: 'Unverified Admin Email Spoof',
    operation: 'update',
    path: '/storeConfig/main',
    auth: { uid: 'spoof_uid', email: 'yy1357911@gmail.com', email_verified: false },
    payload: { isAcceptingOrders: false },
    expectedResult: 'PERMISSION_DENIED',
    reason: 'email_verified must be strictly true.',
  },
  {
    id: 4,
    name: 'Price Tampering on Order Create',
    operation: 'create',
    path: '/orders/order_tamper_price',
    auth: null,
    payload: {
      totalPacks: 4,
      subtotal: 320,
      comboDiscount: 20,
      shippingFee: 0,
      totalAmount: 10, // tampered!
    },
    expectedResult: 'PERMISSION_DENIED',
    reason: 'totalAmount must equal subtotal - comboDiscount + shippingFee.',
  },
  {
    id: 5,
    name: 'Discount Tampering on Order Create',
    operation: 'create',
    path: '/orders/order_tamper_discount',
    auth: null,
    payload: {
      totalPacks: 1,
      subtotal: 80,
      comboDiscount: 10, // tampered for 1 pack!
      shippingFee: 0,
      totalAmount: 70,
    },
    expectedResult: 'PERMISSION_DENIED',
    reason: 'comboDiscount must equal floor(totalPacks / 2) * 10.',
  },
  {
    id: 6,
    name: 'Status Shortcutting on Order Create',
    operation: 'create',
    path: '/orders/order_shortcut',
    auth: null,
    payload: {
      status: 'baking',
      manufactureDate: '2026-12-12',
    },
    expectedResult: 'PERMISSION_DENIED',
    reason: 'New guest orders must start at pending_payment with empty manufactureDate.',
  },
  {
    id: 7,
    name: 'Capacity Bypass Without Atomic Config Update',
    operation: 'create',
    path: '/orders/order_no_batch',
    auth: null,
    payload: {
      status: 'pending_payment',
      totalRawGrams: 190,
    },
    expectedResult: 'PERMISSION_DENIED',
    reason: 'getAfter(/storeConfig/main) must atomically reflect lastOrderId and incremented batchUsedGrams.',
  },
  {
    id: 8,
    name: 'Guest Batch Capacity Reset Attack',
    operation: 'update',
    path: '/storeConfig/main',
    auth: null,
    payload: {
      batchUsedGrams: 0,
      isAcceptingOrders: true,
    },
    expectedResult: 'PERMISSION_DENIED',
    reason: 'Guests can only increment batchUsedGrams with a matching new order.',
  },
  {
    id: 9,
    name: 'Closed Store Order Injection',
    operation: 'create',
    path: '/orders/order_when_closed',
    auth: null,
    payload: {
      status: 'pending_payment',
    },
    expectedResult: 'PERMISSION_DENIED',
    reason: 'get(/storeConfig/main).data.isAcceptingOrders must be true.',
  },
  {
    id: 10,
    name: 'Cash-on-Pickup Paired with 7-11 Delivery',
    operation: 'create',
    path: '/orders/order_invalid_cod',
    auth: null,
    payload: {
      pickupMethod: '711_myship',
      paymentMethod: 'cash_on_pickup',
    },
    expectedResult: 'PERMISSION_DENIED',
    reason: 'cash_on_pickup is restricted exclusively to makung_pickup.',
  },
  {
    id: 11,
    name: 'Shadow / Ghost Field Injection',
    operation: 'create',
    path: '/orders/order_ghost_field',
    auth: null,
    payload: {
      isAdminApproved: true,
    },
    expectedResult: 'PERMISSION_DENIED',
    reason: 'hasOnly() rejects any unapproved keys.',
  },
  {
    id: 12,
    name: 'Resource Poisoning via Oversized ID or Notes',
    operation: 'create',
    path: `/orders/${'a'.repeat(200)}`,
    auth: null,
    payload: {
      notes: 'x'.repeat(2000),
    },
    expectedResult: 'PERMISSION_DENIED',
    reason: 'isValidId() limits ID to <= 128 chars and notes <= 400 chars.',
  },
];
