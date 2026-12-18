-- What an owner can change about the wheel: the settings (cost, odds, duplicate bonuses, on or off) and, per item, whether it is on the wheel
-- and what it costs in the lucky shop.
create function public.update_wheel_settings(p_actor uuid, p_config jsonb) returns void language plpgsql as $$
declare
  before jsonb;
  o jsonb := p_config -> 'odds';
  d jsonb := p_config -> 'dup';
  total numeric := (o->>'normal')::numeric + (o->>'rare')::numeric + (o->>'epic')::numeric + (o->>'legendary')::numeric + (o->>'mythic')::numeric;
begin
  perform public.require_admin_level(p_actor, true);
  if total <> 100 then raise exception 'The chances must add up to 100, they add up to %', total; end if;
  select to_jsonb(s) - 'id' into before from public.settings s for update;
  update public.settings set
    wheel_on = (p_config->>'on')::boolean, spin_cost = (p_config->>'cost')::int,
    odds_normal = (o->>'normal')::numeric, odds_rare = (o->>'rare')::numeric, odds_epic = (o->>'epic')::numeric,
    odds_legendary = (o->>'legendary')::numeric, odds_mythic = (o->>'mythic')::numeric,
    dup_normal = (d->>'normal')::int, dup_rare = (d->>'rare')::int, dup_epic = (d->>'epic')::int,
    dup_legendary = (d->>'legendary')::int, dup_mythic = (d->>'mythic')::int
  where id;
  perform public.log_event(p_actor, 'wheel.settings', null, null, before, p_config, null, true);
end $$;

drop function public.update_item(uuid, uuid, int, boolean, text);
create function public.update_item(p_actor uuid, p_item uuid, p_price int, p_active boolean, p_rarity text, p_on_wheel boolean, p_lucky_price int)
returns void language plpgsql as $$
declare before jsonb;
begin
  perform public.require_admin_level(p_actor, true);
  select jsonb_build_object('price', price, 'active', active, 'rarity', rarity, 'on_wheel', on_wheel, 'lucky_price', lucky_price)
    into before from public.items where id = p_item for update;
  update public.items set price = p_price, active = p_active, rarity = p_rarity, on_wheel = p_on_wheel, lucky_price = p_lucky_price where id = p_item;
  perform public.log_event(p_actor, 'item.change', p_item, null, before,
    jsonb_build_object('price', p_price, 'active', p_active, 'rarity', p_rarity, 'on_wheel', p_on_wheel, 'lucky_price', p_lucky_price), null, true);
end $$;

revoke execute on function public.update_wheel_settings, public.update_item from public, anon, authenticated;
grant execute on function public.update_wheel_settings, public.update_item to service_role;
