-- FoodMitra order-flow reliability patch
-- Run once in Supabase SQL Editor AFTER enable_home_delivery.sql,
-- delivery_partner_setup.sql, and restaurant_rider_assignment.sql.
-- Safe to re-run.

alter table public.orders enable row level security;

-- 1) Store every service area selected by a rider. Keep service_area for older app versions.
alter table public.delivery_partners
  add column if not exists service_areas text[] not null default '{}';
update public.delivery_partners
set service_areas = array[service_area]
where service_areas is null or cardinality(service_areas)=0;
alter table public.delivery_partners
  alter column service_areas set default '{}';

-- 2) Rider app currently creates profiles as approved (owner-requested no-approval flow).
-- Match the insert policy to that behavior so signup is not rejected by RLS.
drop policy if exists "Users can apply as delivery partners" on public.delivery_partners;
create policy "Users can apply as delivery partners"
on public.delivery_partners for insert to authenticated
with check (user_id = (select auth.uid()) and status = 'approved');

-- 3) Allow kitchen accounts to read/update only their own restaurant's orders.
drop policy if exists "FoodMitra kitchens can view their restaurant orders" on public.orders;
create policy "FoodMitra kitchens can view their restaurant orders"
on public.orders for select to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and (p.role = 'admin' or (p.role = 'kitchen' and p.restaurant_id = orders.restaurant_id))
  )
  or exists (
    select 1 from public.kitchen_restaurants kr
    where kr.user_id = (select auth.uid())
      and kr.restaurant_id = orders.restaurant_id
  )
);

drop policy if exists "FoodMitra kitchens can update their restaurant orders" on public.orders;
create policy "FoodMitra kitchens can update their restaurant orders"
on public.orders for update to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and (p.role = 'admin' or (p.role = 'kitchen' and p.restaurant_id = orders.restaurant_id))
  )
  or exists (
    select 1 from public.kitchen_restaurants kr
    where kr.user_id = (select auth.uid())
      and kr.restaurant_id = orders.restaurant_id
  )
)
with check (
  exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and (p.role = 'admin' or (p.role = 'kitchen' and p.restaurant_id = orders.restaurant_id))
  )
  or exists (
    select 1 from public.kitchen_restaurants kr
    where kr.user_id = (select auth.uid())
      and kr.restaurant_id = orders.restaurant_id
  )
);

-- 4) Admin dispatch queue must be able to read all unassigned home-delivery orders.
drop policy if exists "FoodMitra admins can view all orders for dispatch" on public.orders;
create policy "FoodMitra admins can view all orders for dispatch"
on public.orders for select to authenticated
using (
  exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  )
);

-- 5) Riders can see only ready/unassigned delivery orders in their selected service areas,
-- plus orders already assigned to them.
drop policy if exists "Approved delivery partners can view available orders" on public.orders;
create policy "Approved delivery partners can view available orders"
on public.orders for select to authenticated
using (
  exists (
    select 1 from public.delivery_partners dp
    where dp.user_id = (select auth.uid())
      and dp.status = 'approved'
      and (
        (dp.is_online = true
          and orders.fulfillment_method = 'delivery'
          and orders.status = 'ready'
          and orders.delivery_partner_id is null
          and orders.area = any(
            case when cardinality(dp.service_areas) > 0
              then dp.service_areas else array[dp.service_area] end
          )
        )
        or orders.delivery_partner_id = (select auth.uid())
      )
  )
);

-- 6) Eligible riders must match ANY selected service area, not only the first area.
create or replace function public.restaurant_available_riders(p_order_id uuid)
returns table(user_id uuid, full_name text, mobile text, vehicle_type text)
language plpgsql
security definer
set search_path = ''
as $$
declare v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where id = p_order_id;
  if not found then raise exception 'Order not found.'; end if;
  if not exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and (p.role = 'admin' or (p.role = 'kitchen' and p.restaurant_id = v_order.restaurant_id))
  ) and not exists (
    select 1 from public.kitchen_restaurants kr
    where kr.user_id = auth.uid() and kr.restaurant_id = v_order.restaurant_id
  ) then
    raise exception 'You are not allowed to assign riders for this restaurant.';
  end if;
  if v_order.status <> 'ready' or v_order.fulfillment_method <> 'delivery' or v_order.delivery_partner_id is not null then
    raise exception 'Only unassigned, ready delivery orders can be assigned.';
  end if;
  return query
    select dp.user_id, dp.full_name, dp.mobile, dp.vehicle_type
    from public.delivery_partners dp
    where dp.status = 'approved'
      and dp.is_online = true
      and v_order.area = any(
        case when cardinality(dp.service_areas) > 0
          then dp.service_areas else array[dp.service_area] end
      )
    order by dp.last_seen_at desc nulls last, dp.full_name;
end;
$$;

create or replace function public.restaurant_assign_delivery_partner(
  p_order_id uuid,
  p_partner_user_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_order public.orders%rowtype;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found.'; end if;
  if not exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and (p.role = 'admin' or (p.role = 'kitchen' and p.restaurant_id = v_order.restaurant_id))
  ) and not exists (
    select 1 from public.kitchen_restaurants kr
    where kr.user_id = auth.uid() and kr.restaurant_id = v_order.restaurant_id
  ) then
    raise exception 'You are not allowed to assign riders for this restaurant.';
  end if;
  if v_order.status <> 'ready' or v_order.fulfillment_method <> 'delivery' or v_order.delivery_partner_id is not null then
    raise exception 'Only unassigned, ready delivery orders can be assigned.';
  end if;
  if not exists (
    select 1 from public.delivery_partners dp
    where dp.user_id = p_partner_user_id
      and dp.status = 'approved'
      and dp.is_online = true
      and v_order.area = any(
        case when cardinality(dp.service_areas) > 0
          then dp.service_areas else array[dp.service_area] end
      )
  ) then
    raise exception 'Selected rider is no longer online or is outside this delivery area.';
  end if;
  update public.orders
    set delivery_partner_id = p_partner_user_id,
        status = 'out_for_delivery',
        updated_at = now()
    where id = p_order_id;
  return jsonb_build_object('order_id', p_order_id, 'delivery_partner_id', p_partner_user_id, 'status', 'out_for_delivery');
end;
$$;

-- 7) Claiming from Rider app validates online status AND the order's service area.
create or replace function public.delivery_claim_order(p_order_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_order public.orders%rowtype;
begin
  if not exists (
    select 1 from public.delivery_partners dp
    where dp.user_id = auth.uid() and dp.status = 'approved' and dp.is_online = true
  ) then
    raise exception 'Go online before accepting a delivery request.';
  end if;
  update public.orders o
  set delivery_partner_id = auth.uid(), status = 'out_for_delivery', updated_at = now()
  where o.id = p_order_id
    and o.fulfillment_method = 'delivery'
    and o.status = 'ready'
    and o.delivery_partner_id is null
    and exists (
      select 1 from public.delivery_partners dp
      where dp.user_id = auth.uid()
        and o.area = any(
          case when cardinality(dp.service_areas) > 0
            then dp.service_areas else array[dp.service_area] end
        )
    )
  returning o.* into v_order;
  if not found then
    raise exception 'Order is no longer available or is outside your selected service areas.';
  end if;
  return jsonb_build_object('order_id', v_order.id, 'status', v_order.status);
end;
$$;

revoke all on function public.restaurant_available_riders(uuid) from public;
revoke all on function public.restaurant_assign_delivery_partner(uuid, uuid) from public;
revoke all on function public.delivery_claim_order(uuid) from public;
grant execute on function public.restaurant_available_riders(uuid) to authenticated;
grant execute on function public.restaurant_assign_delivery_partner(uuid, uuid) to authenticated;
grant execute on function public.delivery_claim_order(uuid) to authenticated;

-- Refresh PostgREST's schema cache so the new service_areas field is immediately visible.
notify pgrst, 'reload schema';


-- 8) Customers can read only their own orders so the Customer app's order
-- history can follow the order through every status transition.
drop policy if exists "Customers can view their own orders" on public.orders;
create policy "Customers can view their own orders"
on public.orders for select to authenticated
using (customer_id = (select auth.uid()));

notify pgrst, 'reload schema';
