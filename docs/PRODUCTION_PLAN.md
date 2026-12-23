# FoodMitra production rollout

## Protected branches
- `master`: current sample deployment; do not change during production work.
- `sample-backup-2026-12-23`: point-in-time backup of the working sample.
- `production-development`: isolated branch for production work and testing.

## Current verified repository shape
- Customer app: `customer/index.html`
- Restaurant app: `restaurant/index.html`
- Restaurant application/admin review: `register.html`, `admin/partners/index.html`
- Partner app: `partner/index.html`
- Supabase SQL foundation: `supabase/schema.sql` and related setup scripts.

## Release gates

### 1. Backend and security
- Review the live Supabase schema against the SQL in this repository before applying any migration.
- Keep Supabase service-role keys out of browser code and public GitHub files.
- Confirm row-level security for customer profiles, restaurant ownership, orders and order items.
- Move order creation and price/fee calculations into trusted database functions or server-side endpoints; never trust totals supplied by the browser.
- Add audit records for admin approvals and order status changes.
- Test that a customer cannot read another customer's orders and a kitchen cannot access another kitchen's data.

### 2. Restaurant onboarding and menu
- Admin reviews applications and approves/rejects them.
- Approved restaurant owner is linked to exactly one restaurant record.
- Owner can create/edit categories and menu items, set prices and mark availability.
- Public customer app lists only approved, active restaurants and available items.
- Confirm restaurant documents and applicable FSSAI requirements before activation.

### 3. Customer ordering
- Authenticate customers before placing an order.
- Validate mobile number, service area, item availability and prices on the server.
- Save order and order items atomically.
- Show order confirmation and customer order history.
- Start with cash on delivery or pickup only if the restaurant explicitly confirms the process; do not represent demo checkout as a real order.

### 4. Payments, delivery and notifications
- Integrate a payment gateway only after the business account is approved and webhook signature verification is implemented.
- Never store card details or expose gateway secrets in the frontend.
- Configure delivery radius, delivery fee, opening hours, cancellation/refund rules and customer support contact.
- Add reliable order notifications and status updates.

### 5. Testing and launch
- Test customer, restaurant-owner and admin roles on Android and desktop.
- Test empty states, slow networks, duplicate submissions, invalid inputs and permission boundaries.
- Complete privacy policy, terms, cancellation/refund policy and support details.
- Pilot with a small, confirmed service area before public marketing.
- Promote changes to `master` only after owner acceptance and a successful test pass.

## Business details still requiring owner confirmation
- Final menu and prices.
- Operating hours and days.
- Pickup/delivery availability and exact service radius.
- Delivery charges and who fulfills deliveries.
- COD/online payment preference and payment-gateway account.
- Restaurant contact/support number and cancellation/refund policy.
- FSSAI and other applicable business documents.

## Safety rule
Do not apply SQL to the live Supabase project or change the live `master` branch as part of this plan without reviewing the exact migration and confirming the target project. The sample remains the rollback point.
