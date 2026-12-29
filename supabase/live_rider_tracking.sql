-- FoodMitra live rider tracking
-- Run once in Supabase Dashboard -> SQL Editor. Safe to re-run.

alter table public.orders
  add column if not exists delivery_latitude double precision,
  add column if not exists delivery_longitude double precision;

alter table public.orders
  drop constraint if exists orders_delivery_coordinates_check;
alter table public.orders
  add constraint orders_delivery_coordinates_check
  check (
    (delivery_latitude is null and delivery_longitude is null)
    or
    (delivery_latitude between -90 and 90 and delivery_longitude between -180 and 180)
  );

create table if not exists public.rider_locations (
  order_id uuid primary key references public.orders(id) on delete cascade,
  rider_user_id uuid not null references public.delivery_partners(user_id) on delete cascade,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  heading double precision,
  speed_mps double precision,
  accuracy_m double precision,
  captured_at timestamptz not null default now()
);

create index if not exists rider_locations_rider_idx
  on public.rider_locations(rider_user_id, captured_at desc);

alter table public.rider_locations enable row level security;
-- Table privileges are granted to authenticated users; RLS below limits each row.
grant select, insert, update on public.rider_locations to authenticated;

drop policy if exists "Riders can view their own live locations" on public.rider_locations;
create policy "Riders can view their own live locations"
on public.rider_locations for select to authenticated
using (rider_user_id = (select auth.uid()));

drop policy if exists "Customers can view assigned rider location" on public.rider_locations;
create policy "Customers can view assigned rider location"
on public.rider_locations for select to authenticated
using (exists (
  select 1 from public.orders o
  where o.id = order_id
    and o.customer_id = (select auth.uid())
    and o.status = 'out_for_delivery'
));

drop policy if exists "Kitchen can view assigned rider location" on public.rider_locations;
create policy "Kitchen can view assigned rider location"
on public.rider_locations for select to authenticated
using (exists (
  select 1 from public.orders o
  where o.id = order_id
    and public.is_kitchen_for(o.restaurant_id)
));

drop policy if exists "Assigned riders can publish their live location" on public.rider_locations;
create policy "Assigned riders can publish their live location"
on public.rider_locations for insert to authenticated
with check (
  rider_user_id = (select auth.uid())
  and exists (
    select 1 from public.orders o
    join public.delivery_partners dp on dp.user_id = o.delivery_partner_id
    where o.id = order_id
      and o.delivery_partner_id = (select auth.uid())
      and o.status = 'out_for_delivery'
      and dp.status = 'approved'
  )
);

drop policy if exists "Assigned riders can update their live location" on public.rider_locations;
create policy "Assigned riders can update their live location"
on public.rider_locations for update to authenticated
using (rider_user_id = (select auth.uid()))
with check (
  rider_user_id = (select auth.uid())
  and exists (
    select 1 from public.orders o
    where o.id = order_id
      and o.delivery_partner_id = (select auth.uid())
      and o.status = 'out_for_delivery'
  )
);

-- New 8-argument order RPC saves the customer's GPS pin when shared at checkout.
-- The original 6-argument function remains in place for backwards compatibility.
create or replace function public.place_delivery_order(
  p_restaurant_id uuid,
  p_customer_name text,
  p_mobile text,
  p_area text,
  p_delivery_address text,
  p_items jsonb,
  p_delivery_latitude double precision,
  p_delivery_longitude double precision
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_order_id uuid;
  v_subtotal bigint := 0;
  v_item jsonb;
  v_menu_id uuid;
  v_qty integer;
  v_menu_name text;
  v_price integer;
begin
  if v_user_id is null then raise exception 'Please sign in before placing an order.'; end if;
  if length(trim(coalesce(p_customer_name,''))) not between 1 and 60 then raise exception 'Enter your name.'; end if;
  if coalesce(p_mobile,'') !~ '^[6-9][0-9]{9}$' then raise exception 'Enter a valid 10-digit mobile number.'; end if;
  if p_area not in ('Kapra','Sainikpuri','AS Rao Nagar') then raise exception 'Choose a valid delivery area.'; end if;
  if length(trim(coalesce(p_delivery_address,''))) not between 10 and 500 then raise exception 'Enter your complete delivery address.'; end if;
  if (p_delivery_latitude is null) <> (p_delivery_longitude is null) then
    raise exception 'Location pin is incomplete. Please share location again or continue without it.';
  end if;
  if p_delivery_latitude is not null and
     (p_delivery_latitude not between -90 and 90 or p_delivery_longitude not between -180 and 180) then
    raise exception 'Delivery location pin is invalid.';
  end if;
  if p_items is null or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>50 then raise exception 'Your cart is empty or has too many different items.'; end if;
  if not exists(select 1 from public.restaurants r where r.id=p_restaurant_id and r.is_active=true and r.is_accepting_orders=true) then raise exception 'This kitchen is not currently accepting delivery orders.'; end if;
  for v_item in select value from jsonb_array_elements(p_items) loop
    v_menu_id := (v_item->>'menu_item_id')::uuid;
    v_qty := (v_item->>'quantity')::integer;
    if v_qty<1 or v_qty>50 then raise exception 'Item quantity must be between 1 and 50.'; end if;
    select mi.name,mi.price_paise into v_menu_name,v_price
      from public.menu_items mi
      where mi.id=v_menu_id and mi.restaurant_id=p_restaurant_id and mi.is_available=true
      for share;
    if not found then raise exception 'A menu item is unavailable. Refresh the menu and try again.'; end if;
    v_subtotal := v_subtotal + (v_price::bigint*v_qty);
  end loop;
  if v_subtotal<=0 or v_subtotal>2147483647 then raise exception 'Order total is invalid.'; end if;
  insert into public.orders(
    customer_id,restaurant_id,customer_name,mobile,delivery_address,area,
    fulfillment_method,payment_method,payment_status,status,
    subtotal_paise,delivery_fee_paise,total_paise,delivery_latitude,delivery_longitude
  )
  values(
    v_user_id,p_restaurant_id,trim(p_customer_name),p_mobile,trim(p_delivery_address),p_area,
    'delivery','cod','pending','new',v_subtotal::integer,0,v_subtotal::integer,
    p_delivery_latitude,p_delivery_longitude
  )
  returning id into v_order_id;
  for v_item in select value from jsonb_array_elements(p_items) loop
    v_menu_id := (v_item->>'menu_item_id')::uuid;
    v_qty := (v_item->>'quantity')::integer;
    select mi.name,mi.price_paise into v_menu_name,v_price
      from public.menu_items mi
      where mi.id=v_menu_id and mi.restaurant_id=p_restaurant_id and mi.is_available=true
      for share;
    insert into public.order_items(order_id,menu_item_id,item_name,unit_price_paise,quantity,line_total_paise)
    values(v_order_id,v_menu_id,v_menu_name,v_price,v_qty,v_price*v_qty);
  end loop;
  return v_order_id;
end;
$$;

revoke all on function public.place_delivery_order(uuid,text,text,text,text,jsonb,double precision,double precision) from public;
grant execute on function public.place_delivery_order(uuid,text,text,text,text,jsonb,double precision,double precision) to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'rider_locations'
     ) then
    alter publication supabase_realtime add table public.rider_locations;
  end if;
end $$;

-- Remove the last GPS point when a delivery ends; location history is not retained.
create or replace function public.clear_finished_rider_location()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status in ('delivered','completed','cancelled','rejected') then
    delete from public.rider_locations where order_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists clear_finished_rider_location_trigger on public.orders;
create trigger clear_finished_rider_location_trigger
after update of status on public.orders
for each row
execute function public.clear_finished_rider_location();

-- Refresh PostgREST schema cache for the new tracking table and RPC.
notify pgrst, 'reload schema';
