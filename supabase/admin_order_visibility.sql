-- FoodMitra admin order visibility
-- Run once in Supabase SQL Editor if the admin dispatch list reports an RLS error.
alter table public.orders enable row level security;

drop policy if exists "FoodMitra admins can view all orders for dispatch" on public.orders;
create policy "FoodMitra admins can view all orders for dispatch"
on public.orders
for select
to authenticated
using (
  exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin'
  )
);
