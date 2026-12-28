-- FoodMitra home-delivery migration
-- Run once in Supabase SQL Editor after the existing pickup-order setup.
alter table public.orders alter column fulfillment_method set default 'delivery';
alter table public.orders drop constraint if exists orders_fulfillment_method_check;
alter table public.orders add constraint orders_fulfillment_method_check check (fulfillment_method in ('pickup','delivery'));

alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check check (status in ('new','accepted','rejected','preparing','ready','out_for_delivery','delivered','completed','cancelled'));

drop policy if exists "Customers can create own orders" on public.orders;
create policy "Customers can create own orders" on public.orders for insert to authenticated with check (customer_id=(select auth.uid()) and status='new' and payment_method='cod' and payment_status='pending' and delivery_fee_paise=0 and fulfillment_method='delivery');

create or replace function public.place_delivery_order(p_restaurant_id uuid,p_customer_name text,p_mobile text,p_area text,p_delivery_address text,p_items jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare
 v_user_id uuid := auth.uid(); v_order_id uuid; v_subtotal bigint := 0; v_item jsonb; v_menu_id uuid; v_qty integer; v_menu_name text; v_price integer;
begin
 if v_user_id is null then raise exception 'Please sign in before placing an order.'; end if;
 if length(trim(coalesce(p_customer_name,''))) not between 1 and 60 then raise exception 'Enter your name.'; end if;
 if coalesce(p_mobile,'') !~ '^[6-9][0-9]{9}$' then raise exception 'Enter a valid 10-digit mobile number.'; end if;
 if p_area not in ('Kapra','Sainikpuri','AS Rao Nagar') then raise exception 'Choose a valid delivery area.'; end if;
 if length(trim(coalesce(p_delivery_address,''))) not between 10 and 500 then raise exception 'Enter your complete delivery address.'; end if;
 if p_items is null or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>50 then raise exception 'Your cart is empty or has too many different items.'; end if;
 if not exists(select 1 from public.restaurants r where r.id=p_restaurant_id and r.is_active=true and r.is_accepting_orders=true) then raise exception 'This kitchen is not currently accepting delivery orders.'; end if;
 for v_item in select value from jsonb_array_elements(p_items) loop
  v_menu_id := (v_item->>'menu_item_id')::uuid; v_qty := (v_item->>'quantity')::integer;
  if v_qty<1 or v_qty>50 then raise exception 'Item quantity must be between 1 and 50.'; end if;
  select mi.name,mi.price_paise into v_menu_name,v_price from public.menu_items mi where mi.id=v_menu_id and mi.restaurant_id=p_restaurant_id and mi.is_available=true for share;
  if not found then raise exception 'A menu item is unavailable. Refresh the menu and try again.'; end if;
  v_subtotal := v_subtotal + (v_price::bigint*v_qty);
 end loop;
 if v_subtotal<=0 or v_subtotal>2147483647 then raise exception 'Order total is invalid.'; end if;
 insert into public.orders(customer_id,restaurant_id,customer_name,mobile,delivery_address,area,fulfillment_method,payment_method,payment_status,status,subtotal_paise,delivery_fee_paise,total_paise)
 values(v_user_id,p_restaurant_id,trim(p_customer_name),p_mobile,trim(p_delivery_address),p_area,'delivery','cod','pending','new',v_subtotal::integer,0,v_subtotal::integer) returning id into v_order_id;
 for v_item in select value from jsonb_array_elements(p_items) loop
  v_menu_id := (v_item->>'menu_item_id')::uuid; v_qty := (v_item->>'quantity')::integer;
  select mi.name,mi.price_paise into v_menu_name,v_price from public.menu_items mi where mi.id=v_menu_id and mi.restaurant_id=p_restaurant_id and mi.is_available=true for share;
  insert into public.order_items(order_id,menu_item_id,item_name,unit_price_paise,quantity,line_total_paise) values(v_order_id,v_menu_id,v_menu_name,v_price,v_qty,v_price*v_qty);
 end loop;
 return v_order_id;
end; $$;
revoke all on function public.place_delivery_order(uuid,text,text,text,text,jsonb) from public;
grant execute on function public.place_delivery_order(uuid,text,text,text,text,jsonb) to authenticated;