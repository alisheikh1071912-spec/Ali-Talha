# Security Specification (ALI Store Firestore Rules)

## 1. Data Invariants
1. **Product Catalog Integrity**: Public shoppers can read products (`get`, `list`), but only a verified store Admin (`alitalhas2011@gmail.com` with `email_verified == true` or listed in `/admins/{uid}`) can create, update, or delete products. Prices must stay within `500 <= pricePkr <= 50000`, and `updatedAt` must equal `request.time`.
2. **PII Isolation on Orders**: `/orders/{orderId}` contains customer phone numbers and street addresses. Unauthenticated users and other customers must NEVER be able to `get` or `list` other customers' orders. Only Admins (or the matching authenticated `customerUid` for their own orders) can read orders.
3. **Order Integrity & Status Transitions**: Newly created orders must start with `status == 'pending_verification'`, valid bounded item summaries (`1 <= itemSummaries.size() <= 20`), positive totals, and server timestamps (`createdAt == request.time`, `updatedAt == request.time`). Only an Admin can update order status or verification flags, and `createdAt`, `orderCode`, and `customerUid` remain immutable.
4. **Call & Verification Logs**: `/callLogs/{logId}` can only be read (`get`, `list`), updated, or deleted by Admins. Creation requires strict schema, length bounds, and server timestamp `createdAt == request.time`.
5. **Default Deny**: Any unmatched path is denied (`match /{document=**} { allow read, write: if false; }`).

## 2. Dirty Dozen Attack Payloads (Must Return PERMISSION_DENIED)
1. Guest creates a product in `/products/fake-1` -> DENIED (not admin).
2. Unverified-email admin attempt on `/products/p1` -> DENIED (`email_verified == false`).
3. Admin creates a product with shadow field `hacked: true` -> DENIED (`hasOnly` check).
4. Guest calls `get` on `/orders/order-1` -> DENIED (PII read restricted).
5. Guest calls `list` on `/orders` -> DENIED (no unauthenticated scraping).
6. Signed-in user A queries `/orders` with `where('customerUid', '==', 'userB')` -> DENIED (`allow list` enforces `resource.data.customerUid == request.auth.uid`).
7. Guest creates an order with pre-approved `status: 'delivered'` -> DENIED (must start as `'pending_verification'`).
8. Guest creates an order with spoofed `createdAt` in the past -> DENIED (`createdAt == request.time`).
9. Guest creates an order with oversized 10KB `address` string -> DENIED (`address.size() <= 300`).
10. Signed-in non-admin user attempts `update` on `/orders/order-1` to mark it `'verified'` -> DENIED (admin-only update).
11. Admin updates `/orders/order-1` and mutates immutable `orderCode` or `createdAt` -> DENIED (immortal field check).
12. Guest reads `/callLogs` -> DENIED (admin-only reads).
