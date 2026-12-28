-- FoodMitra: restaurant-requested Admin rider assignment queue
-- Run once in Supabase SQL Editor before using the new Move to Admin button.
alter table public.orders
  add column if not exists admin_assignment_requested_at timestamptz;

create index if not exists orders_admin_assignment_queue_idx
  on public.orders (admin_assignment_requested_at desc)
  where admin_assignment_requested_at is not null
    and delivery_partner_id is null;
