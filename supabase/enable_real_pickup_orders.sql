-- FoodMitra: enable real customer pickup orders for both kitchens.
-- Run this complete script once in Supabase SQL Editor.
-- No payment gateway or delivery service is enabled by this migration.

create extension if not exists pgcrypto;
alter table public.orders add column if not exists fulfillment_method text not null default 'pickup';
alter table public.orders drop constraint if exists orders_fulfillment_method_check;
alter table public.orders add constraint orders_fulfillment_method_check check(fulfillment_method='pickup');

do $$
declare rid uuid;
begin
 insert into public.restaurants(name,slug,area,is_active)
 values('Fries & Steamy Bites','fries-and-steamy-bites','Kapra',true)
 on conflict(slug) do update set name=excluded.name,area=excluded.area,is_active=true
 returning id into rid;
 insert into public.menu_categories(restaurant_id,name,sort_order)
 values(rid,'Breakfast',1),(rid,'Lunch',2),(rid,'Roti & Curry',3),(rid,'Noodles',4)
 on conflict(restaurant_id,name) do nothing;
 if not exists(select 1 from public.menu_items where restaurant_id=rid) then
  insert into public.menu_items(restaurant_id,category_id,name,description,price_paise,is_available)
  select rid,c.id,v.name,v.description,v.price_paise,true
  from (values
   ('Breakfast','Morning Tea (1 cup)','Freshly prepared tea',2400),
   ('Breakfast','Bread Pakoda (2 pcs)','Crispy bread pakoda',7400),
   ('Lunch','Veg Lunch (1 meal)','Homestyle veg lunch',13400),
   ('Lunch','Egg Biryani (1 plate)','Aromatic egg biryani',16400),
   ('Lunch','Veg Biryani (1 plate)','Aromatic vegetable biryani',14400),
   ('Roti & Curry','Roti (1 pc)','Fresh wheat roti',1400),
   ('Roti & Curry','Mix Veg Curry (200 ml)','Mixed vegetable curry',7400),
   ('Roti & Curry','Aloo Curry (200 ml)','Homestyle potato curry',6400),
   ('Roti & Curry','Daal (200 ml)','Homestyle dal',5400),
   ('Noodles','Maggi (1 bowl)','Classic masala Maggi',7400),
   ('Noodles','Egg Maggi (1 bowl)','Maggi with egg',9400),
   ('Noodles','Chow Mein (1 plate)','Street-style chow mein',11400)
  ) as v(category_name,name,description,price_paise)
  join public.menu_categories c on c.restaurant_id=rid and c.name=v.category_name;
 end if;
end $$;

create table if not exists public.kitchen_restaurants(
 user_id uuid not null references auth.users(id) on delete cascade,
 restaurant_id uuid not null references public.restaurants(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(user_id,restaurant_id)
);
alter table public.kitchen_restaurants enable row level security;
drop policy if exists "Kitchen users can view own restaurant memberships" on public.kitchen_restaurants;
create policy "Kitchen users can view own restaurant memberships"
on public.kitchen_restaurants for select to authenticated using(user_id=(select auth.uid()));

update public.profiles p
set role='kitchen',
 restaurant_id=coalesce(p.restaurant_id,(select id from public.restaurants where slug='ghar-ka-zaika'))
from auth.users u
where u.id=p.id and lower(u.email)='ranjankumar12352@gmail.com';

insert into public.kitchen_restaurants(user_id,restaurant_id)
select p.id,r.id from public.profiles p
join auth.users u on u.id=p.id cross join public.restaurants r
where lower(u.email)='ranjankumar12352@gmail.com'
and r.slug in('ghar-ka-zaika','fries-and-steamy-bites')
on conflict do nothing;

create or replace function public.is_kitchen_for(target_restaurant uuid)
returns boolean language sql stable security definer set search_path=''
as $$
 select exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='admin')
 or exists(select 1 from public.kitchen_restaurants kr where kr.user_id=(select auth.uid()) and kr.restaurant_id=target_restaurant)
 or exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='kitchen' and p.restaurant_id=target_restaurant);
$$;

drop policy if exists "Customers can create own orders" on public.orders;
create policy "Customers can create own orders" on public.orders
for insert to authenticated with check(
 customer_id=(select auth.uid()) and status='new' and payment_method='cod'
 and payment_status='pending' and delivery_fee_paise=0 and fulfillment_method='pickup'
);

do $$
begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='orders') then
  alter publication supabase_realtime add table public.orders;
 end if;
end $$;

-- Atomic checkout: validate live menu prices and save the order plus all items in one transaction.
create or replace function public.place_pickup_order(
 p_restaurant_id uuid,
 p_customer_name text,
 p_mobile text,
 p_area text,
 p_items jsonb
)
returns uuid
language plpgsql
security invoker
set search_path=''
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
 if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 then
  raise exception 'Your cart is empty.';
 end if;
 if jsonb_array_length(p_items) > 50 then raise exception 'Too many different items in one order.'; end if;
 if coalesce(trim(p_customer_name),'')='' then raise exception 'Enter your name.'; end if;
 if p_mobile !~ '^[6-9][0-9]{9}$' then raise exception 'Enter a valid 10-digit mobile number.'; end if;
 if p_area not in ('Kapra','Sainikpuri','AS Rao Nagar') then raise exception 'Choose a valid pickup area.'; end if;

 for v_item in select value from jsonb_array_elements(p_items)
 loop
  v_menu_id := (v_item->>'menu_item_id')::uuid;
  v_qty := (v_item->>'quantity')::integer;
  if v_qty < 1 or v_qty > 50 then raise exception 'Item quantity must be between 1 and 50.'; end if;
  select mi.name,mi.price_paise into v_menu_name,v_price
  from public.menu_items mi join public.restaurants r on r.id=mi.restaurant_id
  where mi.id=v_menu_id and mi.restaurant_id=p_restaurant_id and mi.is_available=true and r.is_active=true
  for share of mi;
  if not found then raise exception 'A menu item is unavailable. Refresh the menu and try again.'; end if;
  v_subtotal := v_subtotal + (v_price::bigint * v_qty);
 end loop;
 if v_subtotal > 2147483647 then raise exception 'Order total is too high.'; end if;

 insert into public.orders(
  customer_id,restaurant_id,customer_name,mobile,delivery_address,area,
  payment_method,payment_status,status,subtotal_paise,delivery_fee_paise,total_paise,fulfillment_method
 ) values (
  v_user_id,p_restaurant_id,trim(p_customer_name),p_mobile,'Customer pickup',p_area,
  'cod','pending','new',v_subtotal::integer,0,v_subtotal::integer,'pickup'
 ) returning id into v_order_id;

 for v_item in select value from jsonb_array_elements(p_items)
 loop
  v_menu_id := (v_item->>'menu_item_id')::uuid;
  v_qty := (v_item->>'quantity')::integer;
  select mi.name,mi.price_paise into v_menu_name,v_price
  from public.menu_items mi join public.restaurants r on r.id=mi.restaurant_id
  where mi.id=v_menu_id and mi.restaurant_id=p_restaurant_id and mi.is_available=true and r.is_active=true
  for share of mi;
  insert into public.order_items(order_id,menu_item_id,item_name,unit_price_paise,quantity,line_total_paise)
  values(v_order_id,v_menu_id,v_menu_name,v_price,v_qty,v_price*v_qty);
 end loop;
 return v_order_id;
end;
$$;
revoke all on function public.place_pickup_order(uuid,text,text,text,jsonb) from public;
grant execute on function public.place_pickup_order(uuid,text,text,text,jsonb) to authenticated;
