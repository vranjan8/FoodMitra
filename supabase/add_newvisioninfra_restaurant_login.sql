-- FoodMitra: grant restaurant dashboard access to the three approved email accounts.
-- Before running: create/confirm all three accounts in Supabase Authentication > Users.
-- Then run this entire file in Supabase SQL Editor.

do $$
declare
  account_email text;
  target_user_id uuid;
  default_restaurant_id uuid;
  missing_emails text[] := array[]::text[];
begin
  select id into default_restaurant_id
  from public.restaurants
  where slug = 'ghar-ka-zaika' and is_active = true
  limit 1;

  if default_restaurant_id is null then
    raise exception 'Active Ghar Ka Zaika restaurant was not found.';
  end if;

  foreach account_email in array array[
    'vivekplayzone@gmail.com',
    'newvisioninfra432@gmail.com',
    'ranjankumar12352@gmail.com'
  ]
  loop
    select id into target_user_id
    from auth.users
    where lower(email) = lower(account_email)
    order by created_at desc
    limit 1;

    if target_user_id is null then
      missing_emails := array_append(missing_emails, account_email);
      continue;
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
  end loop;

  if cardinality(missing_emails) > 0 then
    raise exception 'Create these users in Supabase Authentication > Users first, then rerun this SQL: %', array_to_string(missing_emails, ', ');
  end if;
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
where lower(u.email) in (
  lower('vivekplayzone@gmail.com'),
  lower('newvisioninfra432@gmail.com'),
  lower('ranjankumar12352@gmail.com')
)
order by u.email, r.name;
