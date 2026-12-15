-- How rare a shop item is (its price follows from it, set by the app), and hats as a fourth kind of thing to wear.
alter table public.items add column rarity text not null default 'normal'
  check (rarity in ('normal', 'rare', 'epic', 'legendary', 'mythic'));

alter table public.items drop constraint items_type_check;
alter table public.items add constraint items_type_check
  check (type in ('avatar', 'frame', 'badge', 'hat', 'priority_booking', 'study_benefit', 'real_good'));

drop function public.create_item(uuid, text, text, text, int, text);
create function public.create_item(p_actor uuid, p_shop text, p_type text, p_name text, p_price int, p_look text, p_rarity text)
returns uuid language plpgsql as $$
declare made public.items;
begin
  perform public.require_admin_level(p_actor, true);
  insert into public.items (shop, type, name, price, look, rarity) values (p_shop, p_type, p_name, p_price, p_look, p_rarity) returning * into made;
  perform public.log_event(p_actor, 'item.create', made.id, null, null, to_jsonb(made), null, true);
  return made.id;
end $$;

drop function public.update_item(uuid, uuid, int, boolean);
create function public.update_item(p_actor uuid, p_item uuid, p_price int, p_active boolean, p_rarity text) returns void language plpgsql as $$
declare before jsonb;
begin
  perform public.require_admin_level(p_actor, true);
  select jsonb_build_object('price', price, 'active', active, 'rarity', rarity) into before from public.items where id = p_item for update;
  update public.items set price = p_price, active = p_active, rarity = p_rarity where id = p_item;
  perform public.log_event(p_actor, 'item.change', p_item, null, before,
    jsonb_build_object('price', p_price, 'active', p_active, 'rarity', p_rarity), null, true);
end $$;

do $$
declare f text;
begin
  foreach f in array array['create_item', 'update_item']
  loop
    execute format('revoke execute on function public.%I from public, anon, authenticated', f);
    execute format('grant execute on function public.%I to service_role', f);
  end loop;
end $$;
