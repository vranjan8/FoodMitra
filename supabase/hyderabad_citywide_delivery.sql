-- FoodMitra: enable Hyderabad-wide customer delivery and rider matching.
-- Run this once in the Supabase SQL Editor after the existing home-delivery
-- and delivery-partner multi-area setup scripts.

-- Customer orders can now use Hyderabad as the delivery city.
alter table public.orders add column if not exists delivery_latitude double precision;
alter table public.orders add column if not exists delivery_longitude double precision;
alter table public.orders drop constraint if exists orders_area_check;
alter table public.orders add constraint orders_area_check
  check (area in ('Kapra','Sainikpuri','AS Rao Nagar','Hyderabad'));

-- Riders can choose All Hyderabad in addition to the existing local areas.
alter table public.delivery_partners
  drop constraint if exists delivery_partners_service_area_check;
alter table public.delivery_partners
  add constraint delivery_partners_service_area_check
  check (service_area in ('Kapra','Sainikpuri','AS Rao Nagar','Hyderabad'));
alter table public.delivery_partners
  drop constraint if exists delivery_partners_service_areas_check;
alter table public.delivery_partners
  add constraint delivery_partners_service_areas_check
  check (
    service_areas <@ array['Kapra','Sainikpuri','AS Rao Nagar','Hyderabad']::text[]
    and cardinality(service_areas) between 1 and 4
  );

-- Update the order-creation RPC used by the customer app, including map coordinates.
create or replace function public.place_delivery_order(
  p_restaurant_id uuid,
  p_customer_name text,
  p_mobile text,
  p_area text,
  p_delivery_address text,
  p_items jsonb,
  p_delivery_latitude double precision default null,
  p_delivery_longitude double precision default null
)
returns uuid language plpgsql security definer set search_path='' as $$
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
 if p_area not in ('Kapra','Sainikpuri','AS Rao Nagar','Hyderabad') then raise exception 'Choose Hyderabad as the delivery city.'; end if;
 if length(trim(coalesce(p_delivery_address,''))) not between 10 and 500 then raise exception 'Enter your complete delivery address.'; end if;
 if p_delivery_latitude is not null and (p_delivery_latitude < -90 or p_delivery_latitude > 90) then raise exception 'Invalid delivery latitude.'; end if;
 if p_delivery_longitude is not null and (p_delivery_longitude < -180 or p_delivery_longitude > 180) then raise exception 'Invalid delivery longitude.'; end if;
 if p_items is null or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>50 then raise exception 'Your cart is empty or has too many different items.'; end if;
 if not exists(select 1 from public.restaurants r where r.id=p_restaurant_id and r.is_active=true and r.is_accepting_orders=true) then raise exception 'This kitchen is not currently accepting delivery orders.'; end if;
 for v_item in select value from jsonb_array_elements(p_items) loop
  v_menu_id := (v_item->>'menu_item_id')::uuid;
  v_qty := (v_item->>'quantity')::integer;
  if v_qty<1 or v_qty>50 then raise exception 'Item quantity must be between 1 and 50.'; end if;
  select mi.name,mi.price_paise into v_menu_name,v_price from public.menu_items mi where mi.id=v_menu_id and mi.restaurant_id=p_restaurant_id and mi.is_available=true for share;
  if not found then raise exception 'A menu item is unavailable. Refresh the menu and try again.'; end if;
  v_subtotal := v_subtotal + (v_price::bigint*v_qty);
 end loop;
 if v_subtotal<=0 or v_subtotal>2147483647 then raise exception 'Order total is invalid.'; end if;
 insert into public.orders(customer_id,restaurant_id,customer_name,mobile,delivery_address,area,delivery_latitude,delivery_longitude,fulfillment_method,payment_method,payment_status,status,subtotal_paise,delivery_fee_paise,total_paise)
 values(v_user_id,p_restaurant_id,trim(p_customer_name),p_mobile,trim(p_delivery_address),p_area,p_delivery_latitude,p_delivery_longitude,'delivery','cod','pending','new',v_subtotal::integer,0,v_subtotal::integer)
 returning id into v_order_id;
 for v_item in select value from jsonb_array_elements(p_items) loop
  v_menu_id := (v_item->>'menu_item_id')::uuid;
  v_qty := (v_item->>'quantity')::integer;
  select mi.name,mi.price_paise into v_menu_name,v_price from public.menu_items mi where mi.id=v_menu_id and mi.restaurant_id=p_restaurant_id and mi.is_available=true for share;
  insert into public.order_items(order_id,menu_item_id,item_name,unit_price_paise,quantity,line_total_paise)
  values(v_order_id,v_menu_id,v_menu_name,v_price,v_qty,v_price*v_qty);
 end loop;
 return v_order_id;
end; $$;
revoke all on function public.place_delivery_order(uuid,text,text,text,text,jsonb,double precision,double precision) from public;
grant execute on function public.place_delivery_order(uuid,text,text,text,text,jsonb,double precision,double precision) to authenticated;

-- Citywide riders can see and claim any Hyderabad order. Local riders remain area-limited.
drop policy if exists "Approved delivery partners can view available orders" on public.orders;
create policy "Approved delivery partners can view available orders"
on public.orders for select to authenticated
using (
 exists (
  select 1 from public.delivery_partners dp
  where dp.user_id=(select auth.uid()) and dp.status='approved'
   and (
    (dp.is_online=true and fulfillment_method='delivery' and status='ready'
     and delivery_partner_id is null
     and ('Hyderabad'=any(dp.service_areas) or area=any(dp.service_areas)))
    or delivery_partner_id=(select auth.uid())
   )
 )
);

create or replace function public.delivery_claim_order(p_order_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_order public.orders%rowtype;
begin
 if not exists(select 1 from public.delivery_partners dp
  where dp.user_id=auth.uid() and dp.status='approved' and dp.is_online=true) then
  raise exception 'Go online before accepting a delivery request.';
 end if;
 update public.orders o
 set delivery_partner_id=auth.uid(),status='out_for_delivery',updated_at=now()
 where o.id=p_order_id and o.fulfillment_method='delivery'
  and o.status='ready' and o.delivery_partner_id is null
  and exists(select 1 from public.delivery_partners dp
   where dp.user_id=auth.uid()
    and ('Hyderabad'=any(dp.service_areas) or o.area=any(dp.service_areas)))
 returning o.* into v_order;
 if not found then raise exception 'This order is not available in your delivery areas, or another rider has taken it.'; end if;
 return jsonb_build_object('order_id',v_order.id,'status',v_order.status);
end; $$;
revoke all on function public.delivery_claim_order(uuid) from public;
grant execute on function public.delivery_claim_order(uuid) to authenticated;

create or replace function public.restaurant_available_riders(p_order_id uuid)
returns table(user_id uuid,full_name text,mobile text,vehicle_type text)
language plpgsql security definer set search_path='' as $$
declare v_order public.orders%rowtype;
begin
 select * into v_order from public.orders where id=p_order_id;
 if not found then raise exception 'Order not found.'; end if;
 if not exists(select 1 from public.profiles p where p.id=auth.uid()
  and (p.role='admin' or (p.role='kitchen' and p.restaurant_id=v_order.restaurant_id))) then
  raise exception 'You are not allowed to assign riders for this restaurant.';
 end if;
 if v_order.status<>'ready' or v_order.fulfillment_method<>'delivery' or v_order.delivery_partner_id is not null then
  raise exception 'Only unassigned, ready delivery orders can be assigned.';
 end if;
 return query select dp.user_id,dp.full_name,dp.mobile,dp.vehicle_type
 from public.delivery_partners dp
 where dp.status='approved' and dp.is_online=true
  and ('Hyderabad'=any(dp.service_areas) or v_order.area=any(dp.service_areas))
 order by dp.last_seen_at desc nulls last,dp.full_name;
end; $$;
revoke all on function public.restaurant_available_riders(uuid) from public;
grant execute on function public.restaurant_available_riders(uuid) to authenticated;

create or replace function public.restaurant_assign_delivery_partner(p_order_id uuid,p_partner_user_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_order public.orders%rowtype;
begin
 select * into v_order from public.orders where id=p_order_id for update;
 if not found then raise exception 'Order not found.'; end if;
 if not exists(select 1 from public.profiles p where p.id=auth.uid()
  and (p.role='admin' or (p.role='kitchen' and p.restaurant_id=v_order.restaurant_id))) then
  raise exception 'You are not allowed to assign riders for this restaurant.';
 end if;
 if v_order.status<>'ready' or v_order.fulfillment_method<>'delivery' or v_order.delivery_partner_id is not null then
  raise exception 'Only unassigned, ready delivery orders can be assigned.';
 end if;
 if not exists(select 1 from public.delivery_partners dp
  where dp.user_id=p_partner_user_id and dp.status='approved' and dp.is_online=true
   and ('Hyderabad'=any(dp.service_areas) or v_order.area=any(dp.service_areas))) then
  raise exception 'Selected rider is not online or has not selected this delivery area.';
 end if;
 update public.orders set delivery_partner_id=p_partner_user_id,status='out_for_delivery',updated_at=now()
 where id=p_order_id;
 return jsonb_build_object('order_id',p_order_id,'delivery_partner_id',p_partner_user_id,'status','out_for_delivery');
end; $$;
revoke all on function public.restaurant_assign_delivery_partner(uuid,uuid) from public;
grant execute on function public.restaurant_assign_delivery_partner(uuid,uuid) to authenticated;


-- Let an approved rider change their own service areas from the Delivery Partner app.
create or replace function public.delivery_update_service_areas(p_service_areas text[])
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_partner public.delivery_partners%rowtype;
begin
 if p_service_areas is null or cardinality(p_service_areas)<1 or cardinality(p_service_areas)>4 then
  raise exception 'Select at least one delivery area.';
 end if;
 if not (p_service_areas <@ array['Kapra','Sainikpuri','AS Rao Nagar','Hyderabad']::text[]) then
  raise exception 'One or more selected delivery areas are invalid.';
 end if;
 if (select count(distinct x) from unnest(p_service_areas) as x) <> cardinality(p_service_areas) then
  raise exception 'Remove duplicate delivery areas.';
 end if;
 update public.delivery_partners
 set service_areas=p_service_areas,
     service_area=p_service_areas[1]
 where user_id=auth.uid() and status='approved'
 returning * into v_partner;
 if not found then
  raise exception 'Only approved delivery partners can change delivery areas.';
 end if;
 return jsonb_build_object('service_areas',v_partner.service_areas,'service_area',v_partner.service_area);
end;
$$;
revoke all on function public.delivery_update_service_areas(text[]) from public;
grant execute on function public.delivery_update_service_areas(text[]) to authenticated;
