-- DINEZAA initial production database foundation
-- Run this in the Supabase SQL Editor for a NEW DINEZAA project only.
-- Never run against FoodMitra or any unrelated database.

create extension if not exists pgcrypto;

create table if not exists public.customer_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 100),
  phone text not null check (char_length(phone) between 10 and 20),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'Home',
  recipient_name text not null,
  phone text not null,
  address_line text not null,
  landmark text,
  area text not null,
  city text not null default 'Hyderabad',
  state text not null default 'Telangana',
  postal_code text not null,
  delivery_instructions text,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.restaurants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  area text not null,
  city text not null default 'Hyderabad',
  is_open boolean not null default false,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  name text not null,
  description text,
  category text not null,
  price_paise integer not null check (price_paise >= 0),
  image_url text,
  available boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id),
  restaurant_id uuid not null references public.restaurants(id),
  address_id uuid not null references public.customer_addresses(id),
  status text not null default 'placed'
    check (status in ('placed','accepted','preparing','ready','picked_up','delivered','cancelled')),
  subtotal_paise integer not null check (subtotal_paise >= 0),
  delivery_fee_paise integer not null default 0 check (delivery_fee_paise >= 0),
  total_paise integer not null check (total_paise >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  menu_item_id uuid not null references public.menu_items(id),
  item_name text not null,
  unit_price_paise integer not null check (unit_price_paise >= 0),
  quantity integer not null check (quantity between 1 and 30)
);

alter table public.customer_profiles enable row level security;
alter table public.customer_addresses enable row level security;
alter table public.restaurants enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

drop policy if exists "Customers read own profile" on public.customer_profiles;
create policy "Customers read own profile" on public.customer_profiles for select to authenticated using (id = auth.uid());
drop policy if exists "Customers create own profile" on public.customer_profiles;
create policy "Customers create own profile" on public.customer_profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists "Customers update own profile" on public.customer_profiles;
create policy "Customers update own profile" on public.customer_profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "Customers manage own addresses" on public.customer_addresses;
create policy "Customers manage own addresses" on public.customer_addresses for all to authenticated
using (customer_id = auth.uid()) with check (customer_id = auth.uid());

drop policy if exists "Public can read approved restaurants" on public.restaurants;
create policy "Public can read approved restaurants" on public.restaurants for select to anon, authenticated using (approved = true);
drop policy if exists "Public can read available menu items" on public.menu_items;
create policy "Public can read available menu items" on public.menu_items for select to anon, authenticated
using (available = true and exists (select 1 from public.restaurants r where r.id = restaurant_id and r.approved = true));

drop policy if exists "Customers read own orders" on public.orders;
create policy "Customers read own orders" on public.orders for select to authenticated using (customer_id = auth.uid());
drop policy if exists "Customers read own order items" on public.order_items;
create policy "Customers read own order items" on public.order_items for select to authenticated
using (exists (select 1 from public.orders o where o.id = order_id and o.customer_id = auth.uid()));

-- No browser INSERT/UPDATE policy is intentionally granted for orders/order_items.
-- A trusted server-side checkout function must validate prices and create orders.
grant select on public.restaurants, public.menu_items to anon, authenticated;
grant select, insert, update on public.customer_profiles to authenticated;
grant select, insert, update, delete on public.customer_addresses to authenticated;
grant select on public.orders, public.order_items to authenticated;

create or replace function public.create_customer_profile()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.customer_profiles (id, full_name, phone)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name',''), 'New customer'),
    coalesce(nullif(new.raw_user_meta_data ->> 'phone',''), 'Not provided')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_dinezaa on auth.users;
create trigger on_auth_user_created_dinezaa
after insert on auth.users
for each row execute procedure public.create_customer_profile();

-- Seed sample restaurants/menu are deliberately omitted. Add only verified partner data.
