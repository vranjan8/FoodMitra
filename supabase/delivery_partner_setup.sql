-- FoodMitra Delivery Partner app + secure order assignment
-- Run this complete script in Supabase SQL Editor AFTER enable_home_delivery.sql.
create extension if not exists pgcrypto;

create table if not exists public.delivery_partners (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  mobile text not null check (mobile ~ '^[6-9][0-9]{9}$'),
  vehicle_type text not null check (vehicle_type in ('cycle','bike','scooter')),
  vehicle_number text,
  service_area text not null check (service_area in ('Kapra','Sainikpuri','AS Rao Nagar')),
  status text not null default 'pending' check (status in ('pending','approved','rejected','suspended')),
  created_at timestamptz not null default now(),
  approved_at timestamptz
);

alter table public.orders add column if not exists delivery_partner_id uuid references public.delivery_partners(user_id) on delete set null;
alter table public.orders add column if not exists delivery_earning_paise integer not null default 3000 check (delivery_earning_paise >= 0);
alter table public.orders add column if not exists delivered_at timestamptz;

alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
check (status in ('new','accepted','rejected','preparing','ready','out_for_delivery','delivered','completed','cancelled'));

create index if not exists orders_delivery_available_idx
on public.orders(status, fulfillment_method, delivery_partner_id, created_at desc);

alter table public.delivery_partners enable row level security;
drop policy if exists "Delivery partners can view own application" on public.delivery_partners;
create policy "Delivery partners can view own application"
on public.delivery_partners for select to authenticated
using (user_id = (select auth.uid()));
drop policy if exists "Users can apply as delivery partners" on public.delivery_partners;
create policy "Users can apply as delivery partners"
on public.delivery_partners for insert to authenticated
with check (user_id = (select auth.uid()) and status = 'pending');
drop policy if exists "Delivery partners can update own application while pending" on public.delivery_partners;
create policy "Delivery partners can update own application while pending"
on public.delivery_partners for update to authenticated
using (user_id = (select auth.uid()) and status = 'pending')
with check (user_id = (select auth.uid()) and status = 'pending');

drop policy if exists "Approved delivery partners can view available orders" on public.orders;
create policy "Approved delivery partners can view available orders"
on public.orders for select to authenticated
using (
  exists (select 1 from public.delivery_partners dp
          where dp.user_id = (select auth.uid()) and dp.status = 'approved')
  and fulfillment_method = 'delivery'
  and (status = 'ready' and delivery_partner_id is null
       or delivery_partner_id = (select auth.uid()))
);

create or replace function public.delivery_claim_order(p_order_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_order public.orders%rowtype;
begin
 if not exists(select 1 from public.delivery_partners dp where dp.user_id = auth.uid() and dp.status='approved') then
   raise exception 'Your delivery partner account is not approved yet.';
 end if;
 update public.orders
 set delivery_partner_id = auth.uid(), status = 'out_for_delivery', updated_at = now()
 where id = p_order_id and fulfillment_method='delivery' and status='ready' and delivery_partner_id is null
 returning * into v_order;
 if not found then raise exception 'This order was just taken by another delivery partner or is no longer available.'; end if;
 return jsonb_build_object('order_id',v_order.id,'status',v_order.status);
end; $$;

create or replace function public.delivery_complete_order(p_order_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_order public.orders%rowtype;
begin
 update public.orders
 set status='delivered', delivered_at=now(), updated_at=now()
 where id=p_order_id and delivery_partner_id=auth.uid() and status='out_for_delivery'
 returning * into v_order;
 if not found then raise exception 'This order is not assigned to your account or is already completed.'; end if;
 return jsonb_build_object('order_id',v_order.id,'status',v_order.status,'earning_paise',v_order.delivery_earning_paise);
end; $$;

revoke all on function public.delivery_claim_order(uuid) from public;
revoke all on function public.delivery_complete_order(uuid) from public;
grant execute on function public.delivery_claim_order(uuid) to authenticated;
grant execute on function public.delivery_complete_order(uuid) to authenticated;

-- Admin approval is intentionally manual. After reviewing documents, run:
-- update public.delivery_partners set status='approved', approved_at=now() where user_id='AUTH_USER_UUID';


-- Rider duty availability controls (safe to re-run).
alter table public.delivery_partners
  add column if not exists is_online boolean not null default false,
  add column if not exists last_seen_at timestamptz;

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
    raise exception 'Only approved delivery partners can change duty status.';
  end if;
  return jsonb_build_object('is_online', v_partner.is_online);
end;
$$;

revoke all on function public.delivery_set_online(boolean) from public;
grant execute on function public.delivery_set_online(boolean) to authenticated;

-- An offline rider cannot claim a new order.
create or replace function public.delivery_claim_order(p_order_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_order public.orders%rowtype;
begin
 if not exists(select 1 from public.delivery_partners dp where dp.user_id = auth.uid() and dp.status='approved' and dp.is_online=true) then
   raise exception 'Go online before accepting a delivery request.';
 end if;
 update public.orders
 set delivery_partner_id = auth.uid(), status = 'out_for_delivery', updated_at = now()
 where id = p_order_id and fulfillment_method='delivery' and status='ready' and delivery_partner_id is null
 returning * into v_order;
 if not found then raise exception 'This order was just taken by another delivery partner or is no longer available.'; end if;
 return jsonb_build_object('order_id',v_order.id,'status',v_order.status);
end; $$;


-- Restrict unassigned order visibility to riders who are on duty.
drop policy if exists "Approved delivery partners can view available orders" on public.orders;
create policy "Approved delivery partners can view available orders"
on public.orders for select to authenticated
using (
  exists (
    select 1 from public.delivery_partners dp
    where dp.user_id = (select auth.uid())
      and dp.status = 'approved'
      and (
        (dp.is_online = true and fulfillment_method = 'delivery' and status = 'ready' and delivery_partner_id is null)
        or delivery_partner_id = (select auth.uid())
      )
  )
);


-- Admin-only review access for delivery partner applications.
drop policy if exists "FoodMitra admins can view delivery partner applications" on public.delivery_partners;
create policy "FoodMitra admins can view delivery partner applications"
on public.delivery_partners for select to authenticated
using (exists (
  select 1 from public.profiles p
  where p.id = (select auth.uid()) and p.role = 'admin'
));

drop policy if exists "FoodMitra admins can review delivery partner applications" on public.delivery_partners;
create policy "FoodMitra admins can review delivery partner applications"
on public.delivery_partners for update to authenticated
using (exists (
  select 1 from public.profiles p
  where p.id = (select auth.uid()) and p.role = 'admin'
))
with check (
  status in ('pending','approved','rejected','suspended')
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  )
);


-- Secure admin RPC avoids RLS policy recursion/visibility issues during approval.
create or replace function public.admin_set_delivery_partner_status(
  p_user_id uuid,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare v_partner public.delivery_partners%rowtype;
begin
  if not exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  ) then
    raise exception 'Only FoodMitra admins can review delivery partner applications.';
  end if;
  if p_status not in ('pending','approved','rejected','suspended') then
    raise exception 'Invalid delivery partner status.';
  end if;
  update public.delivery_partners
  set status = p_status,
      approved_at = case when p_status = 'approved' then now() else null end
  where user_id = p_user_id
  returning * into v_partner;
  if not found then
    raise exception 'Delivery partner application not found.';
  end if;
  return jsonb_build_object('user_id', v_partner.user_id, 'status', v_partner.status);
end;
$$;

revoke all on function public.admin_set_delivery_partner_status(uuid,text) from public;
grant execute on function public.admin_set_delivery_partner_status(uuid,text) to authenticated;
