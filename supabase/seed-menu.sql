-- FoodMitra sample menu seed for Ghar Ka Zaika
-- These are TEST prices only. Confirm final selling prices before launch.
-- Safe to run again: existing categories/items with the same names are not duplicated.

begin;

with kitchen as (
  select id from public.restaurants where slug = 'ghar-ka-zaika'
),
category_seed(name, sort_order) as (
  values
    ('Breakfast', 1),
    ('Lunch', 2),
    ('Roti & Curry', 3),
    ('Noodles', 4)
)
insert into public.menu_categories (restaurant_id, name, sort_order)
select kitchen.id, category_seed.name, category_seed.sort_order
from kitchen cross join category_seed
on conflict (restaurant_id, name)
do update set sort_order = excluded.sort_order;

with kitchen as (
  select id from public.restaurants where slug = 'ghar-ka-zaika'
),
menu_seed(name, description, category_name, price_paise) as (
  values
    ('Morning Tea', 'Freshly prepared tea', 'Breakfast', 3900),
    ('Bread Pakoda', 'Crispy bread pakoda', 'Breakfast', 4900),
    ('Veg Lunch', 'Rice, 2 wheat rotis, dal tadka and mix veg curry', 'Lunch', 14900),
    ('Veg Biryani', 'Home-style vegetable biryani', 'Lunch', 13900),
    ('Egg Biryani', 'Home-style egg biryani', 'Lunch', 15900),
    ('Roti', 'Fresh wheat rotis', 'Roti & Curry', 1500),
    ('Mix Veg Curry', 'Home-style mixed vegetable curry', 'Roti & Curry', 8900),
    ('Aloo Curry', 'Simple home-style potato curry', 'Roti & Curry', 7900),
    ('Daal', 'Homestyle dal', 'Roti & Curry', 6900),
    ('Maggi', 'Classic masala Maggi', 'Noodles', 6900),
    ('Egg Maggi', 'Maggi prepared with egg', 'Noodles', 8900),
    ('Chow Mein', 'Street-style noodles', 'Noodles', 9900)
)
insert into public.menu_items (restaurant_id, category_id, name, description, price_paise, is_available)
select kitchen.id, categories.id, menu_seed.name, menu_seed.description, menu_seed.price_paise, true
from kitchen
cross join menu_seed
join public.menu_categories categories
  on categories.restaurant_id = kitchen.id
 and categories.name = menu_seed.category_name
where not exists (
  select 1
  from public.menu_items existing
  where existing.restaurant_id = kitchen.id
    and lower(existing.name) = lower(menu_seed.name)
);

commit;

-- Verify the seeded menu:
select c.name as category, m.name as item, m.price_paise / 100.0 as test_price_rupees
from public.menu_items m
join public.menu_categories c on c.id = m.category_id
join public.restaurants r on r.id = m.restaurant_id
where r.slug = 'ghar-ka-zaika'
order by c.sort_order, m.name;
