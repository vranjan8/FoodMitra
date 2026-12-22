-- FoodMitra: create kitchen membership table and assign the existing owner account.
-- Run once in Supabase Dashboard -> SQL Editor -> New query.

create table if not exists public.kitchen_restaurants (
  user_id uuid not null references auth.users(id) on delete cascade,
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, restaurant_id)
);

alter table public.kitchen_restaurants enable row level security;
drop policy if exists "Kitchen users can view own restaurant memberships" on public.kitchen_restaurants;
create policy "Kitchen users can view own restaurant memberships"
on public.kitchen_restaurants
for select to authenticated
using (user_id = (select auth.uid()));

grant select on public.kitchen_restaurants to authenticated;

-- Assign the existing FoodMitra owner account to both active restaurants.
update public.profiles p
set role = 'kitchen',
    restaurant_id = coalesce(p.restaurant_id, (
      select id from public.restaurants where slug = 'ghar-ka-zaika'
    ))
from auth.users u
where u.id = p.id
  and lower(u.email) = 'ranjankumar12352@gmail.com';

insert into public.kitchen_restaurants(user_id, restaurant_id)
select p.id, r.id
from public.profiles p
join auth.users u on u.id = p.id
join public.restaurants r on r.slug in ('ghar-ka-zaika', 'fries-and-steamy-bites')
where lower(u.email) = 'ranjankumar12352@gmail.com'
on conflict do nothing;

-- Verify the assignments:
select u.email, p.role, r.name as restaurant
from public.profiles p
join auth.users u on u.id = p.id
join public.kitchen_restaurants kr on kr.user_id = p.id
join public.restaurants r on r.id = kr.restaurant_id
where lower(u.email) = 'ranjankumar12352@gmail.com'
order by r.name;
