-- Run this once in Supabase Dashboard > SQL Editor > New query.
-- Grants kitchen access to the FoodMitra owner account.
-- This uses the existing Auth user; it does not create a password or expose a secret.

do $$
declare
  owner_user_id uuid;
  kitchen_restaurant_id uuid;
begin
  select id into owner_user_id
  from auth.users
  where lower(email) = lower('ranjankumar12352@gmail.com')
  order by created_at desc
  limit 1;

  if owner_user_id is null then
    raise exception 'No Supabase Auth user found for ranjankumar12352@gmail.com. First create the account and verify its email.';
  end if;

  select id into kitchen_restaurant_id
  from public.restaurants
  where slug = 'ghar-ka-zaika'
  limit 1;

  if kitchen_restaurant_id is null then
    raise exception 'Ghar Ka Zaika restaurant row is missing. Run supabase/schema.sql first.';
  end if;

  insert into public.profiles (id, full_name, role, restaurant_id)
  select owner_user_id,
         coalesce(auth_user.raw_user_meta_data ->> 'full_name', 'FoodMitra Owner'),
         'kitchen',
         kitchen_restaurant_id
  from auth.users as auth_user
  where auth_user.id = owner_user_id
  on conflict (id) do update
    set role = 'kitchen',
        restaurant_id = excluded.restaurant_id;
end $$;

-- Verify the assignment:
select p.id, u.email, p.role, r.name as restaurant
from public.profiles p
join auth.users u on u.id = p.id
left join public.restaurants r on r.id = p.restaurant_id
where lower(u.email) = lower('ranjankumar12352@gmail.com');
