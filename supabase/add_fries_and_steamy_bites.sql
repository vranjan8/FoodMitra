-- FoodMitra: add Fries & Steamy Bites as the second customer-facing restaurant.
-- Run this entire file in Supabase SQL Editor, then click Run.
do $$
declare
  rid uuid;
begin
  insert into public.restaurants (name, slug, area, is_active)
  values ('Fries & Steamy Bites', 'fries-and-steamy-bites', 'Kapra', true)
  on conflict (slug) do update set name = excluded.name, area = excluded.area, is_active = true
  returning id into rid;

  insert into public.menu_categories (restaurant_id, name, sort_order)
  values
    (rid, 'Breakfast', 1),
    (rid, 'Lunch', 2),
    (rid, 'Roti & Curry', 3),
    (rid, 'Noodles', 4)
  on conflict (restaurant_id, name) do nothing;

  if not exists (select 1 from public.menu_items where restaurant_id = rid) then
    insert into public.menu_items (restaurant_id, category_id, name, description, price_paise, is_available)
    select rid, c.id, v.name, v.description, v.price_paise, true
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
    join public.menu_categories c on c.restaurant_id = rid and c.name = v.category_name;
  end if;
end $$;
