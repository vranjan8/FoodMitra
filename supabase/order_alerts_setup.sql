-- FoodMitra restaurant SMS + phone-call fallback alerts.
-- Run once in Supabase SQL Editor AFTER the existing FoodMitra schema/setup.
-- Each restaurant saves its own 10-digit Indian mobile number in the Partner app.

alter table public.restaurants
  add column if not exists alert_phone text;

alter table public.restaurants
  drop constraint if exists restaurants_alert_phone_check;
alter table public.restaurants
  add constraint restaurants_alert_phone_check
  check (alert_phone is null or alert_phone ~ '^[6-9][0-9]{9}$');

alter table public.orders
  add column if not exists restaurant_sms_sent_at timestamptz,
  add column if not exists restaurant_call_sent_at timestamptz,
  add column if not exists restaurant_alert_error text;

create index if not exists orders_pending_alerts_idx
  on public.orders(created_at)
  where status = 'new'
    and (restaurant_sms_sent_at is null or restaurant_call_sent_at is null);

-- Allow an assigned kitchen/admin to save its restaurant alert number.
drop policy if exists "Kitchen can update restaurant alert phone" on public.restaurants;
create policy "Kitchen can update restaurant alert phone"
on public.restaurants
for update to authenticated
using (public.is_kitchen_for(id))
with check (public.is_kitchen_for(id));

-- The Edge Function is invoked once per minute by Supabase Cron.
-- It sends an SMS for each new order immediately, then places one voice call
-- if the order is still NEW after 2 minutes.
--
-- 1) Deploy supabase/functions/order-alerts/index.ts as an Edge Function named
--    order-alerts. Set Edge Function secrets:
--      SUPABASE_URL
--      SUPABASE_SERVICE_ROLE_KEY
--      TWILIO_ACCOUNT_SID
--      TWILIO_AUTH_TOKEN
--      TWILIO_FROM_NUMBER
--
-- 2) Enable pg_cron, pg_net and vault in Supabase Dashboard > Database > Extensions.
--
-- 3) Replace the two values below with your Supabase project URL and service-role
--    key, then run these statements ONCE. Store secrets in Vault; never put them
--    in website JavaScript or commit real credentials to GitHub.
--
-- select vault.create_secret(
--   'https://YOUR_PROJECT_REF.supabase.co/functions/v1/order-alerts',
--   'foodmitra_order_alert_url'
-- );
-- select vault.create_secret(
--   'YOUR_SUPABASE_SERVICE_ROLE_KEY',
--   'foodmitra_order_alert_service_key'
-- );
--
-- select cron.schedule(
--   'foodmitra-order-alerts',
--   '* * * * *',
--   $job$
--   select net.http_post(
--     url := (select decrypted_secret from vault.decrypted_secrets
--             where name = 'foodmitra_order_alert_url' limit 1),
--     headers := jsonb_build_object(
--       'Content-Type', 'application/json',
--       'Authorization', 'Bearer ' ||
--         (select decrypted_secret from vault.decrypted_secrets
--          where name = 'foodmitra_order_alert_service_key' limit 1)
--     ),
--     body := '{}'::jsonb
--   );
--   $job$
-- );
--
-- India note: configure an approved sender/template and ensure your provider
-- account is enabled for Indian SMS and outbound voice. Provider charges apply.
