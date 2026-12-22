-- The 30-day gift: opening the site 30 days in a row (Vietnam time) gives an item that cannot be bought or won.
-- Only new columns and functions, so the version of the site already online keeps working.
alter table public.profiles
  add column streak int not null default 0 check (streak >= 0),
  add column streak_day date;

-- A gift is a hidden item: buying, spinning and the lucky shop already refuse those, and whoever has one can still wear it.
alter table public.items add column gift boolean not null default false,
  add constraint items_gift_hidden check (not (gift and active));

create function public.check_in(p_user uuid) returns jsonb language plpgsql as $$
declare
  today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  who public.profiles;
  prize public.items;
  days int;
begin
  -- the same lock as buy_item(), so two tabs cannot count a day twice
  perform pg_advisory_xact_lock(hashtext(p_user::text));
  select * into who from public.profiles where id = p_user;
  if not found or who.streak_day >= today then return jsonb_build_object('counted', false, 'gift', null); end if;
  -- a finished streak that is still waiting for a gift is not lost by missing days
  days := case when who.streak >= 30 or who.streak_day = today - 1 then who.streak + 1 else 1 end;
  if days >= 30 then
    select * into prize from public.items i
      where i.gift and (i.shop = 'student' or who.tutor_status = 'approved') and not public.shop_closed(p_user, i.shop)
        and not exists (select 1 from public.inventory v where v.user_id = p_user and v.item_id = i.id)
      order by random() limit 1;
    if found then
      insert into public.inventory (user_id, item_id) values (p_user, prize.id);
      perform public.log_event(p_user, 'gift.streak', p_user, null, null, jsonb_build_object('item', prize.id));
      days := 0;
    end if;
  end if;
  update public.profiles set streak = days, streak_day = today where id = p_user;
  return jsonb_build_object('counted', true, 'gift', case when prize.id is not null then to_jsonb(prize) end);
end $$;

-- As in 0033, plus the gift tick.
create or replace function public.edit_items(p_actor uuid, p_ids uuid[], p_patch jsonb, p_prices jsonb) returns int language plpgsql as $$
declare
  was public.items;
  now_is public.items;
  changed int := 0;
begin
  perform public.require_admin_level(p_actor, true);
  for was in select * from public.items where id = any(p_ids) order by id for update loop
    now_is := jsonb_populate_record(was, p_patch);
    now_is.price := coalesce((p_prices ->> was.id::text)::int, was.price);
    if now_is.gift then
      if was.type = 'priority_booking' then raise exception 'Priority booking cannot be a 30-day gift'; end if;
      if (p_patch ->> 'active')::boolean then raise exception 'A 30-day gift stays out of the shop. Untick "30-day gift" first.'; end if;
      now_is.active := false;
    end if;
    update public.items set name = now_is.name, look = now_is.look, rarity = now_is.rarity, price = now_is.price,
      active = now_is.active, on_wheel = now_is.on_wheel, lucky_price = now_is.lucky_price, gift = now_is.gift
      where id = was.id;
    perform public.log_event(p_actor, 'item.change', was.id, null, to_jsonb(was), to_jsonb(now_is), null, true);
    changed := changed + 1;
  end loop;
  return changed;
end $$;

revoke execute on function public.check_in, public.edit_items from public, anon, authenticated;
grant execute on function public.check_in, public.edit_items to service_role;
