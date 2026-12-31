-- FoodMitra: multi-area rider preferences and order visibility.
-- Run once in Supabase SQL Editor after delivery_partner_setup.sql.
alter table public.delivery_partners
  add column if not exists service_areas text[] not null default '{}'::text[];

-- Keep existing single-area applications working.
update public.delivery_partners
set service_areas = array[service_area]
where coalesce(array_length(service_areas,1),0)=0 and service_area is not null;

alter table public.delivery_partners
  drop constraint if exists delivery_partners_service_areas_check;
alter table public.delivery_partners
  add constraint delivery_partners_service_areas_check
  check (service_areas <@ array['Kapra','Sainikpuri','AS Rao Nagar','Hyderabad']::text[] and cardinality(service_areas) between 1 and 4);

-- Only approved riders can see unassigned ready orders in their selected areas.
drop policy if exists "Approved delivery partners can view available orders" on public.orders;
create policy "Approved delivery partners can view available orders"
on public.orders for select to authenticated
using (
  exists (
    select 1 from public.delivery_partners dp
    where dp.user_id = (select auth.uid())
      and dp.status = 'approved'
      and (
        (dp.is_online = true and fulfillment_method = 'delivery'
          and status = 'ready' and delivery_partner_id is null
          and ('Hyderabad'=any(dp.service_areas) or area = any(dp.service_areas)))
        or delivery_partner_id = (select auth.uid())
      )
  )
);

-- Enforce area eligibility server-side when a rider accepts an order.
create or replace function public.delivery_claim_order(p_order_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_order public.orders%rowtype;
begin
 if not exists(
   select 1 from public.delivery_partners dp
   where dp.user_id = auth.uid() and dp.status='approved' and dp.is_online=true
 ) then raise exception 'Go online before accepting a delivery request.'; end if;
 update public.orders o
 set delivery_partner_id = auth.uid(), status = 'out_for_delivery', updated_at = now()
 where o.id = p_order_id and o.fulfillment_method='delivery'
   and o.status='ready' and o.delivery_partner_id is null
   and exists(select 1 from public.delivery_partners dp
     where dp.user_id=auth.uid() and ('Hyderabad'=any(dp.service_areas) or o.area=any(dp.service_areas)))
 returning o.* into v_order;
 if not found then raise exception 'This order is not available in your selected delivery areas, or another rider has taken it.'; end if;
 return jsonb_build_object('order_id',v_order.id,'status',v_order.status);
end; $$;
revoke all on function public.delivery_claim_order(uuid) from public;
grant execute on function public.delivery_claim_order(uuid) to authenticated;

-- Restaurant-side rider list and assignment must respect every selected area.
create or replace function public.restaurant_available_riders(p_order_id uuid)
returns table(user_id uuid, full_name text, mobile text, vehicle_type text)
language plpgsql security definer set search_path = '' as $$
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

create or replace function public.restaurant_assign_delivery_partner(p_order_id uuid,p_partner_user_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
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
 if not exists(select 1 from public.delivery_partners dp where dp.user_id=p_partner_user_id
   and dp.status='approved' and dp.is_online=true and v_order.area=any(dp.service_areas)) then
   raise exception 'Selected rider is not online or has not selected this delivery area.';
 end if;
 update public.orders set delivery_partner_id=p_partner_user_id,status='out_for_delivery',updated_at=now()
 where id=p_order_id;
 return jsonb_build_object('order_id',p_order_id,'delivery_partner_id',p_partner_user_id,'status','out_for_delivery');
end; $$;
revoke all on function public.restaurant_available_riders(uuid) from public;
revoke all on function public.restaurant_assign_delivery_partner(uuid,uuid) from public;
grant execute on function public.restaurant_available_riders(uuid) to authenticated;
grant execute on function public.restaurant_assign_delivery_partner(uuid,uuid) to authenticated;
