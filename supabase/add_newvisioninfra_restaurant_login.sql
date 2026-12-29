-- FoodMitra: grant the additional restaurant login access.
-- First create/confirm this user in Supabase Authentication > Users.
-- Then run this file in Supabase SQL Editor.

do $$
declare
  target_user_id uuid;
  default_restaurant_id uuid;
begin
  select id into target_user_id
  from auth.users
  where lower(email) = lower('newvisioninfra432@gmail.com')
  order by created_at desc
  limit 1;

  if target_user_id is null then
    raise exception 'No Supabase Auth user found for newvisioninfra432@gmail.com. Create the user in Authentication > Users first.';
  end if;

  select id into default_restaurant_id
  from public.restaurants
  where slug = 'ghar-ka-zaika' and is_active = true
  limit 1;

  if default_restaurant_id is null then
    raise exception 'Active Ghar Ka Zaika restaurant was not found.';
  end if;

  insert into public.profiles (id, full_name, role, restaurant_id)
  values (target_user_id, 'FoodMitra Restaurant User', 'kitchen', default_restaurant_id)
  on conflict (id) do update
    set role = 'kitchen',
        restaurant_id = coalesce(public.profiles.restaurant_id, excluded.restaurant_id);

  insert into public.kitchen_restaurants (user_id, restaurant_id)
  select target_user_id, r.id
  from public.restaurants r
  where r.slug in ('ghar-ka-zaika', 'fries-and-steamy-bites')
    and r.is_active = true
  on conflict do nothing;
end $$;

-- Ensure kitchen access checks include all assigned restaurant memberships.
create or replace function public.is_kitchen_for(target_restaurant uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin'
  )
  or exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'kitchen'
      and p.restaurant_id = target_restaurant
  )
  or exists (
    select 1
    from public.kitchen_restaurants kr
    where kr.user_id = (select auth.uid())
      and kr.restaurant_id = target_restaurant
  );
$$;

grant execute on function public.is_kitchen_for(uuid) to authenticated;

select u.email, p.role, r.name as assigned_restaurant
from auth.users u
join public.profiles p on p.id = u.id
join public.kitchen_restaurants kr on kr.user_id = u.id
join public.restaurants r on r.id = kr.restaurant_id
where lower(u.email) = lower('newvisioninfra432@gmail.com')
order by r.name;
