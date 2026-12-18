-- The lucky shop: an item with a lucky price is sold for lucky points, whether or not it is on the wheel.
create function public.lucky_buy(p_user uuid, p_item uuid) returns void language plpgsql as $$
declare i public.items;
begin
  -- the same lock as spin() and buy_item(), so one person's points cannot be spent twice
  perform pg_advisory_xact_lock(hashtext(p_user::text));
  select * into i from public.items where id = p_item;
  if not found or not i.active or i.lucky_price is null then raise exception 'This item is not in the lucky shop'; end if;
  if i.shop = 'tutor' and not exists (select 1 from public.profiles where id = p_user and tutor_status = 'approved') then
    raise exception 'The tutor shop is for approved tutors';
  end if;
  if public.shop_closed(p_user, i.shop) then raise exception 'This shop is closed to you for now'; end if;
  if exists (select 1 from public.inventory where user_id = p_user and item_id = p_item) then
    raise exception 'You already have this item';
  end if;
  if public.lucky_balance(p_user, i.shop) < i.lucky_price then raise exception 'You do not have enough lucky points'; end if;
  insert into public.inventory (user_id, item_id) values (p_user, p_item);
  update public.lucky set points = points - i.lucky_price where user_id = p_user and role = i.shop;
  perform public.log_event(p_user, 'wheel.lucky_buy', p_user, null, null, jsonb_build_object('item', p_item, 'lucky_price', i.lucky_price));
end $$;

revoke execute on function public.lucky_buy from public, anon, authenticated;
grant execute on function public.lucky_buy to service_role;
