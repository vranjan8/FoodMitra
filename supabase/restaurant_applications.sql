-- FoodMitra restaurant partner applications
create table if not exists public.restaurant_applications (
  id uuid primary key default gen_random_uuid(),
  restaurant_name text not null,
  owner_name text not null,
  phone text not null,
  email text,
  address text not null,
  cuisine_type text not null,
  fssai_number text,
  notes text,
  status text not null default 'pending' check (status in ('pending','under_review','approved','rejected')),
  created_at timestamptz not null default now()
);
alter table public.restaurant_applications enable row level security;
drop policy if exists "Anyone can submit a restaurant application" on public.restaurant_applications;
create policy "Anyone can submit a restaurant application"
on public.restaurant_applications for insert
to anon, authenticated
with check (status = 'pending');
-- No public SELECT, UPDATE, or DELETE policy is created. Review applications from the Supabase dashboard.
