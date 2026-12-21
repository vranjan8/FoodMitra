# FoodMitra

**Your Local Food Companion** — starting with **Ghar Ka Zaika** as the only kitchen in the first release, serving the planned Kapra, Sainikpuri and AS Rao Nagar launch area.

## Current prototype

The repository contains a responsive customer website and installable PWA foundation.

- Ghar Ka Zaika is the only restaurant/kitchen listed
- Menu browsing and category filters
- Restaurant/menu search
- Demo cart with quantity controls and subtotal
- PWA manifest, app icon and basic offline cache
- Responsive mobile and desktop layout

## Important demo limitations

This is not yet a live ordering platform. Menu items and displayed prices are draft/sample content and must be confirmed by the kitchen owner. Opening hours, delivery radius, availability, delivery fees and service charges are not configured. Login, order submission, payments, notifications, real-time tracking, database and admin/restaurant dashboards are not connected. The demo checkout does not place orders or collect money.

## Next development steps

1. Confirm Ghar Ka Zaika's final menu, prices, timings, address/service area and delivery arrangements.
2. Add a backend and database for customers, menu, orders and inventory/availability.
3. Build owner/admin order management.
4. Add delivery workflow, customer notifications and payment gateway after account setup.
5. Test with real devices and a small pilot before public launch.

## Preview locally

Open `index.html` in a browser. For PWA install/offline features, serve the folder over HTTPS (or localhost); opening the file directly will not enable service workers.

## Planned launch area

Kapra · Sainikpuri · AS Rao Nagar, Hyderabad

## Planned production stack

A hosted frontend, Supabase/PostgreSQL backend and an approved payment gateway are under consideration. Final choices will be made before connecting real customer data or accepting payments.

## Compliance and operations

Before taking real orders, confirm applicable FSSAI requirements for the kitchen, payment gateway onboarding, partner/consumer terms, privacy policy, refund/cancellation policy, tax/invoicing requirements and safe delivery operations.
