-- FoodMitra Rider self-activation: run this once in Supabase SQL Editor.
-- Riders can create accounts and use rider features without admin approval.
-- Keep authentication required; do not expose delivery orders to anonymous users.

alter table public.delivery_partners
  alter column status set default 'approved';

-- Activate existing pending riders so they are not locked out.
update public.delivery_partners
set status = 'approved',
    approved_at = coalesce(approved_at, now())
where status = 'pending';

-- Keep optional multi-area support compatible with older installations.
alter table public.delivery_partners
  add column if not exists service_areas text[] not null default '{}'::text[];

update public.delivery_partners
set service_areas = array[service_area]
where coalesce(array_length(service_areas, 1), 0) = 0
  and service_area is not null;

-- A signed-in rider may create their own active profile.
drop policy if exists "Users can apply as delivery partners" on public.delivery_partners;
create policy "Riders can create own active profile"
on public.delivery_partners for insert to authenticated
with check (
  user_id = (select auth.uid())
  and status = 'approved'
);

-- Riders may edit only their own profile; never allow changing user_id.
drop policy if exists "Delivery partners can update own application while pending" on public.delivery_partners;
drop policy if exists "Riders can update own profile" on public.delivery_partners;
create policy "Riders can update own profile"
on public.delivery_partners for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()) and status = 'approved');

-- Make available and assigned orders visible to active self-registered riders.
drop policy if exists "Approved delivery partners can view available orders" on public.orders;
drop policy if exists "Active riders can view delivery orders" on public.orders;
create policy "Active riders can view delivery orders"
on public.orders for select to authenticated
using (
  exists (
    select 1 from public.delivery_partners dp
    where dp.user_id = (select auth.uid())
      and dp.status = 'approved'
      and (
        (dp.is_online = true
          and fulfillment_method = 'delivery'
          and status = 'ready'
          and delivery_partner_id is null
          and (coalesce(array_length(dp.service_areas, 1), 0) = 0
               or area = any(dp.service_areas)))
        or delivery_partner_id = (select auth.uid())
      )
  )
);

-- Going online requires a rider profile, not a separate admin approval.
create or replace function public.delivery_set_online(p_is_online boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_partner public.delivery_partners%rowtype;
begin
  update public.delivery_partners
  set is_online = p_is_online,
      last_seen_at = now()
  where user_id = auth.uid()
    and status = 'approved'
  returning * into v_partner;
  if not found then
    raise exception 'Create your rider profile before changing duty status.';
  end if;
  return jsonb_build_object('is_online', v_partner.is_online);
end;
$$;
revoke all on function public.delivery_set_online(boolean) from public;
grant execute on function public.delivery_set_online(boolean) to authenticated;

-- Only self-registered active riders who are online can claim an unassigned ready order.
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
    where dp.user_id = auth.uid()
      and dp.status = 'approved'
      and dp.is_online = true
  ) then
    raise exception 'Go online to accept a delivery request.';
  end if;

  update public.orders o
  set delivery_partner_id = auth.uid(),
      status = 'out_for_delivery',
      updated_at = now()
  where o.id = p_order_id
    and o.fulfillment_method = 'delivery'
    and o.status = 'ready'
    and o.delivery_partner_id is null
    and exists (
      select 1 from public.delivery_partners dp
      where dp.user_id = auth.uid()
        and (coalesce(array_length(dp.service_areas, 1), 0) = 0
             or o.area = any(dp.service_areas))
    )
  returning o.* into v_order;

  if not found then
    raise exception 'This order is unavailable or has already been assigned.';
  end if;
  return jsonb_build_object('order_id', v_order.id, 'status', v_order.status);
end;
$$;
revoke all on function public.delivery_claim_order(uuid) from public;
grant execute on function public.delivery_claim_order(uuid) to authenticated;

-- Restaurant/admin assignment lists also include active self-registered riders.
-- Existing restaurant authorization checks remain in force.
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
  ) then raise exception 'You are not allowed to view riders for this restaurant.'; end if;
  if v_order.status <> 'ready' or v_order.fulfillment_method <> 'delivery' or v_order.delivery_partner_id is not null then
    raise exception 'Only unassigned, ready delivery orders can be assigned.';
  end if;
  return query
  select dp.user_id, dp.full_name, dp.mobile, dp.vehicle_type
  from public.delivery_partners dp
  where dp.status = 'approved'
    and dp.is_online = true
    and (coalesce(array_length(dp.service_areas, 1), 0) = 0 or v_order.area = any(dp.service_areas))
  order by dp.last_seen_at desc nulls last, dp.full_name;
end;
$$;

create or replace function public.restaurant_assign_delivery_partner(p_order_id uuid, p_partner_user_id uuid)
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
  ) then raise exception 'You are not allowed to assign riders for this restaurant.'; end if;
  if v_order.status <> 'ready' or v_order.fulfillment_method <> 'delivery' or v_order.delivery_partner_id is not null then
    raise exception 'Only unassigned, ready delivery orders can be assigned.';
  end if;
  if not exists (
    select 1 from public.delivery_partners dp
    where dp.user_id = p_partner_user_id
      and dp.status = 'approved'
      and dp.is_online = true
      and (coalesce(array_length(dp.service_areas, 1), 0) = 0 or v_order.area = any(dp.service_areas))
  ) then raise exception 'Selected rider is not online or does not serve this area.'; end if;
  update public.orders
  set delivery_partner_id = p_partner_user_id, status = 'out_for_delivery', updated_at = now()
  where id = p_order_id;
  return jsonb_build_object('order_id', p_order_id, 'delivery_partner_id', p_partner_user_id, 'status', 'out_for_delivery');
end;
$$;
revoke all on function public.restaurant_available_riders(uuid) from public;
revoke all on function public.restaurant_assign_delivery_partner(uuid, uuid) from public;
grant execute on function public.restaurant_available_riders(uuid) to authenticated;
grant execute on function public.restaurant_assign_delivery_partner(uuid, uuid) to authenticated;
