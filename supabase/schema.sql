-- FoodMitra database foundation for Supabase (PostgreSQL)
-- Run this in Supabase SQL Editor after creating a new project.
-- This creates secure tables and policies; it does not connect the demo website by itself.

create extension if not exists pgcrypto;

create table if not exists public.restaurants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  area text not null default 'Kapra',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'customer' check (role in ('customer','kitchen','admin')),
  restaurant_id uuid references public.restaurants(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.menu_categories (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  name text not null,
  sort_order integer not null default 0,
  unique (restaurant_id, name)
);

create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  category_id uuid references public.menu_categories(id) on delete set null,
  name text not null,
  description text,
  price_paise integer not null check (price_paise >= 0),
  is_available boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id) on delete restrict,
  restaurant_id uuid not null references public.restaurants(id) on delete restrict,
  customer_name text not null,
  mobile text not null check (mobile ~ '^[6-9][0-9]{9}$'),
  delivery_address text not null,
  area text not null check (area in ('Kapra','Sainikpuri','AS Rao Nagar')),
  payment_method text not null default 'cod' check (payment_method in ('cod','online')),
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','failed','refunded')),
  status text not null default 'new' check (status in ('new','accepted','rejected','preparing','ready','completed','cancelled')),
  subtotal_paise integer not null check (subtotal_paise >= 0),
  delivery_fee_paise integer not null default 0 check (delivery_fee_paise >= 0),
  total_paise integer not null check (total_paise >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (total_paise = subtotal_paise + delivery_fee_paise)
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  menu_item_id uuid references public.menu_items(id) on delete set null,
  item_name text not null,
  unit_price_paise integer not null check (unit_price_paise >= 0),
  quantity integer not null check (quantity between 1 and 50),
  line_total_paise integer not null check (line_total_paise = unit_price_paise * quantity)
);

create index if not exists orders_customer_created_idx on public.orders(customer_id, created_at desc);
create index if not exists orders_restaurant_created_idx on public.orders(restaurant_id, created_at desc);
create index if not exists order_items_order_idx on public.order_items(order_id);
create index if not exists menu_items_restaurant_idx on public.menu_items(restaurant_id, is_available);

-- Automatically create a customer profile when a user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Used by policies to check kitchen access without exposing profile rows.
create or replace function public.is_kitchen_for(target_restaurant uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid())
      and (p.role = 'admin' or (p.role = 'kitchen' and p.restaurant_id = target_restaurant))
  );
$$;

alter table public.restaurants enable row level security;
alter table public.profiles enable row level security;
alter table public.menu_categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Public can view active kitchen/menu details. Writes require trusted setup.
drop policy if exists "Public can view active restaurants" on public.restaurants;
create policy "Public can view active restaurants" on public.restaurants
for select using (is_active = true);

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile" on public.profiles
for select to authenticated using (id = (select auth.uid()) or public.is_kitchen_for(restaurant_id));

drop policy if exists "Public can view menu categories" on public.menu_categories;
create policy "Public can view menu categories" on public.menu_categories
for select using (exists (select 1 from public.restaurants r where r.id = restaurant_id and r.is_active = true));

drop policy if exists "Public can view available menu items" on public.menu_items;
create policy "Public can view available menu items" on public.menu_items
for select using (is_available = true and exists (select 1 from public.restaurants r where r.id = restaurant_id and r.is_active = true));

drop policy if exists "Customers can create own orders" on public.orders;
create policy "Customers can create own orders" on public.orders
for insert to authenticated
with check (customer_id = (select auth.uid()) and status = 'new' and payment_status = 'pending' and delivery_fee_paise = 0);

drop policy if exists "Customers and kitchen can view relevant orders" on public.orders;
create policy "Customers and kitchen can view relevant orders" on public.orders
for select to authenticated
using (customer_id = (select auth.uid()) or public.is_kitchen_for(restaurant_id));

drop policy if exists "Kitchen can update own restaurant orders" on public.orders;
create policy "Kitchen can update own restaurant orders" on public.orders
for update to authenticated
using (public.is_kitchen_for(restaurant_id))
with check (public.is_kitchen_for(restaurant_id));

drop policy if exists "Customers can add items to own new orders" on public.order_items;
create policy "Customers can add items to own new orders" on public.order_items
for insert to authenticated
with check (exists (
  select 1 from public.orders o
  where o.id = order_id and o.customer_id = (select auth.uid()) and o.status = 'new'
));

drop policy if exists "Customers and kitchen can view order items" on public.order_items;
create policy "Customers and kitchen can view order items" on public.order_items
for select to authenticated
using (exists (
  select 1 from public.orders o
  where o.id = order_id
    and (o.customer_id = (select auth.uid()) or public.is_kitchen_for(o.restaurant_id))
));

-- Seed the first FoodMitra kitchen. No menu prices are seeded because the
-- displayed prices in the prototype are estimates and need owner confirmation.
insert into public.restaurants (name, slug, area)
values ('Ghar Ka Zaika', 'ghar-ka-zaika', 'Kapra')
on conflict (slug) do nothing;

-- IMPORTANT: After creating your Supabase Auth user, assign kitchen access
-- from the SQL Editor using that user's auth.users UUID:
-- update public.profiles
-- set role = 'kitchen',
--     restaurant_id = (select id from public.restaurants where slug = 'ghar-ka-zaika')
-- where id = 'PASTE_AUTH_USER_UUID_HERE';
