-- FoodMitra UPI checkout migration.
-- Run this entire file once in Supabase Dashboard > SQL Editor.
-- UPI orders are created with payment_status='pending'. A UPI intent is not proof of payment.
create or replace function public.place_pickup_order(
  p_restaurant_id uuid,
  p_customer_name text,
  p_mobile text,
  p_area text,
  p_items jsonb,
  p_payment_method text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_order_id uuid;
  v_item jsonb;
  v_menu_item public.menu_items%rowtype;
  v_quantity integer;
  v_subtotal integer := 0;
  v_seen integer := 0;
begin
  if v_user_id is null then
    raise exception 'Please sign in before placing an order.';
  end if;
  if p_payment_method not in ('cod','online') then
    raise exception 'Choose a valid payment method.';
  end if;
  if length(trim(coalesce(p_customer_name, ''))) not between 1 and 60 then
    raise exception 'Enter your name (up to 60 characters).';
  end if;
  if coalesce(p_mobile, '') !~ '^[6-9][0-9]{9}$' then
    raise exception 'Enter a valid 10-digit Indian mobile number.';
  end if;
  if p_area not in ('Kapra', 'Sainikpuri', 'AS Rao Nagar') then
    raise exception 'Choose a valid pickup area.';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 30 then
    raise exception 'Your cart is empty or has too many different items.';
  end if;
  if not exists (
    select 1 from public.restaurants r
    where r.id = p_restaurant_id and r.is_active = true
  ) then
    raise exception 'This restaurant is not currently accepting orders.';
  end if;

  insert into public.orders (
    customer_id, restaurant_id, customer_name, mobile,
    delivery_address, area, fulfillment_method,
    payment_method, payment_status, status,
    subtotal_paise, delivery_fee_paise, total_paise
  ) values (
    v_user_id, p_restaurant_id, trim(p_customer_name), p_mobile,
    'Customer pickup - confirm pickup point with restaurant', p_area, 'pickup',
    p_payment_method, 'pending', 'new', 0, 0, 0
  ) returning id into v_order_id;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_seen := v_seen + 1;
    v_quantity := (v_item->>'quantity')::integer;
    if v_quantity not between 1 and 50 then
      raise exception 'Item quantity must be between 1 and 50.';
    end if;
    select * into v_menu_item
    from public.menu_items mi
    where mi.id = (v_item->>'menu_item_id')::uuid
      and mi.restaurant_id = p_restaurant_id
      and mi.is_available = true;
    if not found then
      raise exception 'A menu item is no longer available. Please refresh the menu.';
    end if;
    v_subtotal := v_subtotal + (v_menu_item.price_paise * v_quantity);
    insert into public.order_items (
      order_id, menu_item_id, item_name, unit_price_paise, quantity, line_total_paise
    ) values (
      v_order_id, v_menu_item.id, v_menu_item.name,
      v_menu_item.price_paise, v_quantity, v_menu_item.price_paise * v_quantity
    );
  end loop;

  if v_seen = 0 or v_subtotal <= 0 then
    raise exception 'The order total must be greater than zero.';
  end if;
  update public.orders
  set subtotal_paise = v_subtotal,
      total_paise = v_subtotal,
      updated_at = now()
  where id = v_order_id;

  return v_order_id;
end;
$$;


revoke all on function public.place_pickup_order(uuid, text, text, text, jsonb, text) from public;
grant execute on function public.place_pickup_order(uuid, text, text, text, jsonb, text) to authenticated;
