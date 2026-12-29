# DINEZAA backend setup

This folder is for the DINEZAA project only. Do not connect it to FoodMitra's database.

## What is prepared
- Supabase database schema for customer profiles, saved addresses, approved restaurants, menus and order history.
- Row Level Security policies.
- Customer order tables are read-only from the browser. Do not allow a browser to set its own prices or create arbitrary paid orders.

## Required next setup
1. Create a NEW Supabase project at https://supabase.com/dashboard (do not select or reuse FoodMitra's project).
2. Open SQL Editor in that new project.
3. Paste and run `schema.sql`.
4. In Project Settings > API, copy the Project URL and the publishable key (older projects may label it anon/public key).
5. Send only those two values to the developer in this chat so the DINEZAA browser app can be connected.

## Key safety
- A Supabase publishable/anon key is intended for browser use only when Row Level Security is correctly enabled.
- Never send, paste, or commit the Supabase service_role/secret key, database password, payment secret, or OTP provider secret.
- Do not store customer passwords in app tables. Supabase Auth manages passwords.
- The schema deliberately does not grant direct browser writes to orders. A trusted checkout function/server must validate current menu prices, delivery fees, restaurant status and address ownership before creating an order.

## Current limitations
This is the backend foundation, not yet a live ordering service. Customer auth UI, menu loading, address management, checkout, payment gateway, order notifications, restaurant dashboard and rider workflow still need integration and end-to-end tests. Do not accept real customer payments/orders until those pieces and security checks are complete.

## Authentication references
- https://supabase.com/docs/reference/javascript/auth-signup
- https://supabase.com/docs/reference/javascript/auth-signinwithpassword
- https://supabase.com/docs/guides/database/secure-data
