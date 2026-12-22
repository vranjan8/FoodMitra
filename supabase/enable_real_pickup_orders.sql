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
