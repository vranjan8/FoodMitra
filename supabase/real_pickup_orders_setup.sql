-- FoodMitra real pickup ordering setup (safe to run more than once).
-- Run AFTER schema.sql and add_fries_and_steamy_bites.sql.
-- Associates the existing owner account with both active FoodMitra kitchens.

alter table public.orders
  add column if not exists fulfillment_method text not null default 'pickup';

alter table public.orders
  drop constraint if exists orders_fulfillment_method_check;
alter table public.orders
  add constraint orders_fulfillment_method_check
  check (fulfillment_method in ('pickup'));

create table if not exists public.kitchen_restaurants (
  user_id uuid not null references auth.users(id) on delete cascade,
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, restaurant_id)
);

alter table public.kitchen_restaurants enable row level security;
drop policy if exists "Kitchen users can view own restaurant memberships" on public.kitchen_restaurants;
create policy "Kitchen users can view own restaurant memberships"
on public.kitchen_restaurants for select to authenticated
using (user_id = (select auth.uid()));

create or replace function public.is_kitchen_for(target_restaurant uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  ) or exists (
    select 1 from public.kitchen_restaurants kr
    where kr.user_id = (select auth.uid())
      and kr.restaurant_id = target_restaurant
  ) or exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'kitchen'
      and p.restaurant_id = target_restaurant
  );
$$;

-- Assign the known owner account to both kitchens, without granting admin access.
update public.profiles p
set role = 'kitchen',
    restaurant_id = (select r.id from public.restaurants r where r.slug = 'ghar-ka-zaika' limit 1)
from auth.users u
where p.id = u.id
  and lower(u.email) = lower('ranjankumar12352@gmail.com')
  and exists (select 1 from public.restaurants r where r.slug = 'ghar-ka-zaika');

insert into public.kitchen_restaurants (user_id, restaurant_id)
select u.id, r.id
from auth.users u
cross join public.restaurants r
where lower(u.email) = lower('ranjankumar12352@gmail.com')
  and r.slug in ('ghar-ka-zaika', 'fries-and-steamy-bites')
  and r.is_active = true
on conflict (user_id, restaurant_id) do nothing;

-- Ensure the first kitchen has categories so its owner can add confirmed menu items.
insert into public.menu_categories (restaurant_id, name, sort_order)
select r.id, v.name, v.sort_order
from public.restaurants r
cross join (values
  ('Breakfast', 1),
  ('Lunch', 2),
  ('Roti & Curry', 3),
  ('Noodles', 4)
) as v(name, sort_order)
where r.slug = 'ghar-ka-zaika'
on conflict (restaurant_id, name) do nothing;

-- One atomic, server-validated checkout: menu prices and item names come from
-- the database, not from values sent by the customer's browser.
create or replace function public.place_pickup_order(
  p_restaurant_id uuid,
  p_customer_name text,
  p_mobile text,
  p_area text,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_order_id uuid;
  v_item jsonb;
  v_menu_item public.menu_items%rowtype;
  v_quantity integer;
  v_subtotal integer := 0;
  v_seen integer := 0;
begin
  if v_user_id is null then
    raise exception 'Please sign in before placing an order.';
  end if;
  if length(trim(coalesce(p_customer_name, ''))) not between 1 and 60 then
    raise exception 'Enter your name (up to 60 characters).';
  end if;
  if coalesce(p_mobile, '') !~ '^[6-9][0-9]{9}$' then
    raise exception 'Enter a valid 10-digit Indian mobile number.';
  end if;
  if p_area not in ('Kapra', 'Sainikpuri', 'AS Rao Nagar') then
    raise exception 'Choose a valid pickup area.';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 30 then
    raise exception 'Your cart is empty or has too many different items.';
  end if;
  if not exists (
    select 1 from public.restaurants r
    where r.id = p_restaurant_id and r.is_active = true
  ) then
    raise exception 'This restaurant is not currently accepting orders.';
  end if;

  insert into public.orders (
    customer_id, restaurant_id, customer_name, mobile,
    delivery_address, area, fulfillment_method,
    payment_method, payment_status, status,
    subtotal_paise, delivery_fee_paise, total_paise
  ) values (
    v_user_id, p_restaurant_id, trim(p_customer_name), p_mobile,
    'Customer pickup - confirm pickup point with restaurant', p_area, 'pickup',
    'cod', 'pending', 'new', 0, 0, 0
  ) returning id into v_order_id;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_seen := v_seen + 1;
    v_quantity := (v_item->>'quantity')::integer;
    if v_quantity not between 1 and 50 then
      raise exception 'Item quantity must be between 1 and 50.';
    end if;
    select * into v_menu_item
    from public.menu_items mi
    where mi.id = (v_item->>'menu_item_id')::uuid
      and mi.restaurant_id = p_restaurant_id
      and mi.is_available = true;
    if not found then
      raise exception 'A menu item is no longer available. Please refresh the menu.';
    end if;
    v_subtotal := v_subtotal + (v_menu_item.price_paise * v_quantity);
    insert into public.order_items (
      order_id, menu_item_id, item_name, unit_price_paise, quantity, line_total_paise
    ) values (
      v_order_id, v_menu_item.id, v_menu_item.name,
      v_menu_item.price_paise, v_quantity, v_menu_item.price_paise * v_quantity
    );
  end loop;

  if v_seen = 0 or v_subtotal <= 0 then
    raise exception 'The order total must be greater than zero.';
  end if;
  update public.orders
  set subtotal_paise = v_subtotal,
      total_paise = v_subtotal,
      updated_at = now()
  where id = v_order_id;

  return v_order_id;
end;
$$;

revoke all on function public.place_pickup_order(uuid, text, text, text, jsonb) from public;
grant execute on function public.place_pickup_order(uuid, text, text, text, jsonb) to authenticated;

-- Let assigned kitchens maintain only their own menus.
drop policy if exists "Kitchen can manage own menu categories" on public.menu_categories;
create policy "Kitchen can manage own menu categories" on public.menu_categories
for all to authenticated
using (public.is_kitchen_for(restaurant_id))
with check (public.is_kitchen_for(restaurant_id));

drop policy if exists "Kitchen can manage own menu items" on public.menu_items;
create policy "Kitchen can manage own menu items" on public.menu_items
for all to authenticated
using (public.is_kitchen_for(restaurant_id))
with check (public.is_kitchen_for(restaurant_id));


-- Enable realtime order events where the Supabase project publication supports it.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;
exception when undefined_object then
  raise notice 'supabase_realtime publication is not available; dashboard polling remains enabled.';
end $$;
