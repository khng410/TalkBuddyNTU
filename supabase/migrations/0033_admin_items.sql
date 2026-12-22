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

-- Hiding the priority booking perk only stops new sales: it keeps working while somebody can use it.
create or replace function public.book(p_user uuid, p_meeting uuid) returns timestamptz language plpgsql as $$
declare
  m public.meetings;
  mine public.signups;
  until timestamptz := now() + interval '10 minutes';
begin
  select * into m from public.meetings where id = p_meeting for update;
  if not found or m.status not in ('scheduled', 'live') or m.starts_at + make_interval(mins => m.length_min) < now() then
    raise exception 'This meeting is closed';
  end if;
  if m.tutor_id = p_user then raise exception 'This is your own meeting'; end if;
  if exists (select 1 from public.blocks where tutor_id = m.tutor_id and student_id = p_user) then
    raise exception 'You cannot join this tutor''s meetings';
  end if;
  delete from public.signups where user_id = p_user and status = 'held' and hold_expires_at <= now();
  select * into mine from public.signups where meeting_id = p_meeting and user_id = p_user;
  if mine.status = 'removed' then raise exception 'You were removed from this meeting'; end if;
  if mine.status is not null then return mine.hold_expires_at; end if;
  -- priority holders go first: for 24 hours, but never more than half the time left until the start
  if now() < least(m.created_at + interval '24 hours', m.created_at + (m.starts_at - m.created_at) / 2)
     and exists (select 1 from public.items p where p.type = 'priority_booking'
                 -- once hidden, only an owner who could book this class with it counts, or it would hold back everyone for nobody
                 and (p.active or exists (select 1 from public.inventory v where v.item_id = p.id and v.user_id <> m.tutor_id
                                          and public.usable(v.user_id) and public.has_priority(v.user_id))))
     and not public.has_priority(p_user) then
    raise exception 'Only students with priority booking can sign up for this meeting yet';
  end if;
  if public.seats_taken(p_meeting) >= m.seats then raise exception 'This meeting is full'; end if;
  begin
    insert into public.signups (meeting_id, user_id, status, hold_expires_at) values (p_meeting, p_user, 'held', until);
  exception when unique_violation then
    raise exception 'You are already holding a seat in another class. Confirm or release it first.';
  end;
  perform public.log_event(p_user, 'booking.hold', p_user, p_meeting);
  return until;
end $$;
