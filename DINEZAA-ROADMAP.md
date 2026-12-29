# DINEZAA platform roadmap

## Current branch
- Repository: vranjan8/FoodMitra
- Working branch: dinezaa-rebrand
- The original default branch is not changed by this work.
- GitHub Pages base path remains /FoodMitra/ so existing published URLs and relative links continue to work.

## Brand
DINEZAA is a provisional working brand, not trademark-cleared.
Tagline: Your Neighbourhood Food, Delivered.
Palette: forest #123B2D, leaf #1E6349, saffron #F59A38, warm cream #FFF7E9.
Apps: Customer, Restaurant Partner, Rider, Admin.

## Work completed in this branch
- Added DINEZAA brand icon at icon.svg.
- Updated the root, customer, restaurant, rider and restaurant-partner/admin page branding.
- Updated customer, restaurant and rider PWA manifests.
- Added DINEZAA-BRANDING.md.
- Preserved the FoodMitra repository path in internal links and Supabase email-confirmation redirect URLs.
- Existing customer sign-up UI and Supabase email/password sign-up logic are present in customer/index.html; it is branded as DINEZAA.

## Existing foundation found during repository review
- Static responsive web/PWA pages exist for customer, restaurant, rider and admin/partner applications.
- Supabase client integration and SQL setup files exist.
- Customer menu/cart/account/order-history UI and restaurant order management UI are present.
- The project README describes the app as a prototype. Do not treat all payment, dispatch, live tracking, notifications or role workflows as production-ready until configured and end-to-end tested.

## Remaining build milestones
1. **Customer MVP:** verify create account/sign-in, profile, restaurant/menu browsing, cart, address, checkout validation, order creation and order history.
2. **Restaurant operations:** verify partner application review, restaurant account provisioning, menu editing, order acceptance, preparation and ready-for-pickup transitions.
3. **Rider operations:** complete/verify rider role and approval, dispatch assignment, rider order list, delivery status transitions and secure location sharing.
4. **Admin:** secure role-based access, approve restaurants/riders, manage restaurants and menus, monitor orders, refunds/complaints and reporting.
5. **Backend/security:** audit every SQL migration and RLS policy; enforce server-side prices and delivery fees; prevent users from changing privileged roles; validate all order transitions.
6. **Payments and launch:** integrate a payment gateway only after merchant onboarding; test payment verification/webhooks, refunds, privacy/terms, FSSAI and tax requirements, delivery-area coverage and operational support.

## Important security rule
Never put Supabase service-role keys or payment secrets in browser code. Public pages may use only the Supabase anon/publishable key with strict RLS. Privileged operations must run in trusted server-side functions.

## Free-tier note
GitHub Pages can host the static front end but cannot itself provide a secure database, server-side payment verification or trusted dispatch logic. Supabase free-tier capacity and current limits must be checked before launch. Payment gateways may charge transaction fees even when development hosting is free.

## Testing checklist before calling this live
- Test sign-up and email confirmation on the published customer URL.
- Test login/logout and role restrictions with separate customer, restaurant, rider and admin accounts.
- Test order creation with manipulated client prices and unauthorized restaurant IDs.
- Test restaurant and rider status changes against RLS.
- Test payment success, failure, duplicate webhook and refund flows in sandbox.
- Test rider GPS permissions, stale locations and customer privacy.
- Test mobile layouts and PWA installation on Android.
