-- Allow authenticated kitchen owners to manage their own restaurant menu.
-- Run this once in Supabase Dashboard -> SQL Editor.
create policy "Kitchen can view own restaurant menu items"
on public.menu_items for select to authenticated
using (public.is_kitchen_for(restaurant_id));

create policy "Kitchen can insert own restaurant menu items"
on public.menu_items for insert to authenticated
with check (public.is_kitchen_for(restaurant_id));

create policy "Kitchen can update own restaurant menu items"
on public.menu_items for update to authenticated
using (public.is_kitchen_for(restaurant_id))
with check (public.is_kitchen_for(restaurant_id));

create policy "Kitchen can delete own restaurant menu items"
on public.menu_items for delete to authenticated
using (public.is_kitchen_for(restaurant_id));

create policy "Kitchen can view own restaurant menu categories"
on public.menu_categories for select to authenticated
using (public.is_kitchen_for(restaurant_id));

create policy "Kitchen can insert own restaurant menu categories"
on public.menu_categories for insert to authenticated
with check (public.is_kitchen_for(restaurant_id));

create policy "Kitchen can update own restaurant menu categories"
on public.menu_categories for update to authenticated
using (public.is_kitchen_for(restaurant_id))
with check (public.is_kitchen_for(restaurant_id));

create policy "Kitchen can delete own restaurant menu categories"
on public.menu_categories for delete to authenticated
using (public.is_kitchen_for(restaurant_id));
