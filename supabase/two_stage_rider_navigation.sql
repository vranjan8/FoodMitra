-- FoodMitra: two-stage rider navigation
-- Run this once in Supabase SQL Editor.
alter table public.restaurants
  add column if not exists address text,
  add column if not exists google_maps_url text;

-- Both restaurant kitchens use the exact Google Maps pin shared by the owner.
update public.restaurants
   set address = 'Plot No. 72, Venkatadri Nagar, Yellareddyguda, Secunderabad - 500062',
       google_maps_url = 'https://maps.app.goo.gl/K93WpJEZZeYGJYaH9'
 where lower(name) in ('ghar ka zaika', 'fries & steamy bites');

alter table public.orders
  add column if not exists rider_pickup_confirmed boolean not null default false;

create or replace function public.delivery_confirm_pickup(p_order_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
begin
  select *
    into v_order
    from public.orders
   where id = p_order_id
   for update;

  if not found then
    raise exception 'Order not found.';
  end if;

  if v_order.delivery_partner_id is distinct from auth.uid() then
    raise exception 'This order is not assigned to your rider account.';
  end if;

  if v_order.status <> 'out_for_delivery' then
    raise exception 'Pickup can only be confirmed for an active delivery.';
  end if;

  if coalesce(v_order.rider_pickup_confirmed, false) then
    return jsonb_build_object('order_id', p_order_id, 'rider_pickup_confirmed', true);
  end if;

  update public.orders
     set rider_pickup_confirmed = true,
         updated_at = now()
   where id = p_order_id;

  return jsonb_build_object('order_id', p_order_id, 'rider_pickup_confirmed', true);
end;
$$;

revoke all on function public.delivery_confirm_pickup(uuid) from public;
grant execute on function public.delivery_confirm_pickup(uuid) to authenticated;

-- IMPORTANT: Add the real street address for each restaurant.
-- Example (replace the example address with the actual kitchen address):
-- update public.restaurants
-- set address = 'House/Shop number, Street, Area, Hyderabad, Telangana, PIN'
-- where slug = 'ghar-ka-zaika';
