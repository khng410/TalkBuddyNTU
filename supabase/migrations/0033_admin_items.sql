-- The admin items page: every item with how many people have it, and changing or deleting many at once.
-- update_item stays, so the version of the site already online keeps working until the new one is published.

-- One jsonb value, so a long list is not cut at the API's row limit. A person counts once, whether the item is in
-- their collection, their points history, or both.
create function public.admin_items() returns jsonb language sql stable as $$
  select coalesce(jsonb_agg(to_jsonb(i) || jsonb_build_object('owners', coalesce(o.n, 0)) order by i.price, i.name), '[]'::jsonb)
  from public.items i
  left join (
    select item_id, count(distinct user_id) as n
    from (
      select item_id, user_id from public.inventory
      union all
      select item_id, user_id from public.ledger where item_id is not null
    ) held
    group by item_id
  ) o on o.item_id = i.id
$$;

-- p_patch holds only the columns to change (a lucky_price of null takes the item out of the lucky shop);
-- p_prices holds a new price for each item whose rarity change needs one.
create function public.edit_items(p_actor uuid, p_ids uuid[], p_patch jsonb, p_prices jsonb) returns int language plpgsql as $$
declare
  was public.items;
  now_is public.items;
  changed int := 0;
begin
  perform public.require_admin_level(p_actor, true);
  for was in select * from public.items where id = any(p_ids) order by id for update loop
    now_is := jsonb_populate_record(was, p_patch);
    now_is.price := coalesce((p_prices ->> was.id::text)::int, was.price);
    update public.items set name = now_is.name, look = now_is.look, rarity = now_is.rarity, price = now_is.price,
      active = now_is.active, on_wheel = now_is.on_wheel, lucky_price = now_is.lucky_price
      where id = was.id;
    perform public.log_event(p_actor, 'item.change', was.id, null, to_jsonb(was), to_jsonb(now_is), null, true);
    changed := changed + 1;
  end loop;
  return changed;
end $$;

-- An item someone has, or ever paid for, is only taken out of the shop, so nobody loses it or their history.
create function public.delete_items(p_actor uuid, p_ids uuid[]) returns jsonb language plpgsql as $$
declare
  was public.items;
  deleted int := 0;
  hidden int := 0;
begin
  perform public.require_admin_level(p_actor, true);
  -- the lock stops a purchase from landing between the check and the delete
  for was in select * from public.items where id = any(p_ids) order by id for update loop
    if exists (select 1 from public.inventory where item_id = was.id) or exists (select 1 from public.ledger where item_id = was.id) then
      update public.items set active = false where id = was.id;
      perform public.log_event(p_actor, 'item.change', was.id, null, to_jsonb(was),
        to_jsonb(was) || '{"active": false}', null, true);
      hidden := hidden + 1;
    else
      delete from public.items where id = was.id;
      perform public.log_event(p_actor, 'item.delete', was.id, null, to_jsonb(was), null, null, true);
      deleted := deleted + 1;
    end if;
  end loop;
  return jsonb_build_object('deleted', deleted, 'hidden', hidden);
end $$;

revoke execute on function public.admin_items, public.edit_items, public.delete_items from public, anon, authenticated;
grant execute on function public.admin_items, public.edit_items, public.delete_items to service_role;
