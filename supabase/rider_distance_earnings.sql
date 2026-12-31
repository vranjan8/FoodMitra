-- FoodMitra rider distance-based earnings and on-time bonus
-- Run once in Supabase SQL Editor. Safe to re-run.

alter table public.orders
  add column if not exists rider_accepted_at timestamptz,
  add column if not exists rider_estimated_distance_meters integer,
  add column if not exists rider_estimated_minutes integer,
  add column if not exists rider_actual_distance_meters integer,
  add column if not exists rider_delivery_seconds integer,
  add column if not exists rider_on_time_bonus_paise integer not null default 0;

create table if not exists public.rider_delivery_route_points (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  rider_user_id uuid not null references public.delivery_partners(user_id) on delete cascade,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  captured_at timestamptz not null default now()
);
create index if not exists rider_delivery_route_points_order_time_idx
  on public.rider_delivery_route_points(order_id, captured_at, id);

alter table public.rider_delivery_route_points enable row level security;
grant select, insert on public.rider_delivery_route_points to authenticated;
drop policy if exists "Assigned rider records own route points" on public.rider_delivery_route_points;
create policy "Assigned rider records own route points"
on public.rider_delivery_route_points for insert to authenticated
with check (
  rider_user_id = (select auth.uid())
  and exists (
    select 1 from public.orders o
    where o.id = order_id and o.delivery_partner_id = (select auth.uid())
      and o.status = 'out_for_delivery'
  )
);
drop policy if exists "Riders can view own route points" on public.rider_delivery_route_points;
create policy "Riders can view own route points"
on public.rider_delivery_route_points for select to authenticated
using (rider_user_id = (select auth.uid()));

create or replace function public.delivery_claim_order_v2(
  p_order_id uuid,
  p_start_latitude double precision,
  p_start_longitude double precision
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_estimated_meters integer;
  v_estimated_minutes integer;
begin
  if p_start_latitude not between -90 and 90 or p_start_longitude not between -180 and 180 then
    raise exception 'Allow location access to accept a delivery.';
  end if;
  if not exists (
    select 1 from public.delivery_partners dp
    where dp.user_id = auth.uid() and dp.status = 'approved' and dp.is_online = true
  ) then
    raise exception 'Go online before accepting a delivery request.';
  end if;

  update public.orders
  set delivery_partner_id = auth.uid(),
      status = 'out_for_delivery',
      rider_accepted_at = now(),
      rider_estimated_distance_meters = case
        when delivery_latitude is not null and delivery_longitude is not null then
          ceil(6371000 * 2 * asin(least(1::double precision, sqrt(
            power(sin(radians(delivery_latitude - p_start_latitude) / 2), 2)
            + cos(radians(p_start_latitude)) * cos(radians(delivery_latitude))
            * power(sin(radians(delivery_longitude - p_start_longitude) / 2), 2)
          ))) * 1.3)::integer
        else null end,
      rider_estimated_minutes = case
        when delivery_latitude is not null and delivery_longitude is not null then
          greatest(1, ceil((6371000 * 2 * asin(least(1::double precision, sqrt(
            power(sin(radians(delivery_latitude - p_start_latitude) / 2), 2)
            + cos(radians(p_start_latitude)) * cos(radians(delivery_latitude))
            * power(sin(radians(delivery_longitude - p_start_longitude) / 2), 2)
          ))) * 1.3) / 1000.0 * 3)::integer)
        else null end,
      rider_actual_distance_meters = null,
      rider_delivery_seconds = null,
      rider_on_time_bonus_paise = 0,
      updated_at = now()
  where id = p_order_id and fulfillment_method = 'delivery'
    and status = 'ready' and delivery_partner_id is null
  returning * into v_order;

  if not found then
    raise exception 'This order was just taken by another delivery partner or is no longer available.';
  end if;

  insert into public.rider_delivery_route_points(order_id,rider_user_id,latitude,longitude,captured_at)
  values(p_order_id,auth.uid(),p_start_latitude,p_start_longitude,now());

  return jsonb_build_object(
    'order_id',v_order.id,
    'status',v_order.status,
    'accepted_at',v_order.rider_accepted_at,
    'estimated_distance_meters',v_order.rider_estimated_distance_meters,
    'estimated_minutes',v_order.rider_estimated_minutes
  );
end;
$$;

create or replace function public.delivery_complete_order(p_order_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_distance_meters integer := 0;
  v_duration_seconds integer := 0;
  v_distance_pay_paise integer := 0;
  v_bonus_paise integer := 0;
  v_total_paise integer := 0;
begin
  select * into v_order
  from public.orders
  where id = p_order_id and delivery_partner_id = auth.uid()
    and status = 'out_for_delivery'
  for update;

  if not found then
    raise exception 'This order is not assigned to your account or is already completed.';
  end if;

  if v_order.rider_accepted_at is not null then
    v_duration_seconds := greatest(0, floor(extract(epoch from (now() - v_order.rider_accepted_at)))::integer);
  end if;

  select coalesce(round(sum(
    2 * 6371000 * asin(least(1::double precision, sqrt(
      power(sin(radians(points.latitude - points.previous_latitude) / 2), 2)
      + cos(radians(points.previous_latitude)) * cos(radians(points.latitude))
      * power(sin(radians(points.longitude - points.previous_longitude) / 2), 2)
    )))
  )),0)::integer
  into v_distance_meters
  from (
    select latitude,longitude,
      lag(latitude) over(order by captured_at,id) as previous_latitude,
      lag(longitude) over(order by captured_at,id) as previous_longitude
    from public.rider_delivery_route_points
    where order_id = p_order_id and rider_user_id = auth.uid()
  ) points
  where previous_latitude is not null and previous_longitude is not null;

  if v_distance_meters <= 0 then
    v_distance_meters := coalesce(v_order.rider_estimated_distance_meters,0);
  end if;

  -- ₹8 per kilometre, calculated from GPS route distance.
  v_distance_pay_paise := round(v_distance_meters * 800.0 / 1000.0)::integer;
  -- ₹10 bonus when delivery is confirmed within the distance-based ETA.
  if v_order.rider_estimated_minutes is not null
     and v_duration_seconds <= v_order.rider_estimated_minutes * 60 then
    v_bonus_paise := 1000;
  end if;
  v_total_paise := v_distance_pay_paise + v_bonus_paise;

  update public.orders
  set status = 'delivered',
      delivered_at = now(),
      rider_actual_distance_meters = v_distance_meters,
      rider_delivery_seconds = v_duration_seconds,
      rider_on_time_bonus_paise = v_bonus_paise,
      delivery_earning_paise = v_total_paise,
      updated_at = now()
  where id = p_order_id
  returning * into v_order;

  delete from public.rider_delivery_route_points where order_id = p_order_id;

  return jsonb_build_object(
    'order_id',v_order.id,
    'status',v_order.status,
    'earning_paise',v_total_paise,
    'distance_pay_paise',v_distance_pay_paise,
    'on_time_bonus_paise',v_bonus_paise,
    'distance_meters',v_distance_meters,
    'duration_seconds',v_duration_seconds,
    'estimated_minutes',v_order.rider_estimated_minutes
  );
end;
$$;

revoke all on function public.delivery_claim_order_v2(uuid,double precision,double precision) from public;
revoke all on function public.delivery_complete_order(uuid) from public;
grant execute on function public.delivery_claim_order_v2(uuid,double precision,double precision) to authenticated;
grant execute on function public.delivery_complete_order(uuid) to authenticated;

notify pgrst, 'reload schema';
