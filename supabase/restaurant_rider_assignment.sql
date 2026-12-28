-- FoodMitra: restaurant-side rider assignment
-- Run this script in Supabase SQL Editor after delivery_partner_setup.sql.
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
      and dp.service_area = v_order.area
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
      and dp.service_area = v_order.area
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

revoke all on function public.restaurant_available_riders(uuid) from public;
revoke all on function public.restaurant_assign_delivery_partner(uuid, uuid) from public;
grant execute on function public.restaurant_available_riders(uuid) to authenticated;
grant execute on function public.restaurant_assign_delivery_partner(uuid, uuid) to authenticated;
