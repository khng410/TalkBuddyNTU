-- Weekly goal: two counted classes in a week (Monday to Sunday, Vietnam time) earn one class's points again.
-- Daily challenge: one tick a day, and the 7th gives a legendary item.
-- Only new columns and functions that do more, so the version of the site already online keeps working.
alter table public.ledger drop constraint ledger_kind_check;
alter table public.ledger add constraint ledger_kind_check check (kind in ('earn', 'spend', 'correction', 'bonus'));
alter table public.ledger add column week date;
create unique index ledger_one_bonus on public.ledger (user_id, role, week) where kind = 'bonus';

alter table public.profiles
  add column ticks int not null default 0 check (ticks >= 0),
  add column tick_day date;

/** Classes this person was paid for in the week of p_at, without those they have a warning for. */
create function public.week_classes(p_user uuid, p_role text, p_at timestamptz) returns int language sql stable as $$
  select count(*)::int from public.ledger l join public.meetings m on m.id = l.meeting_id
  where l.user_id = p_user and l.role = p_role and l.kind = 'earn'
    and date_trunc('week', m.starts_at at time zone 'Asia/Ho_Chi_Minh') = date_trunc('week', p_at at time zone 'Asia/Ho_Chi_Minh')
    and not exists (select 1 from public.warnings w where w.user_id = l.user_id and w.meeting_id = l.meeting_id and w.removed_at is null)
$$;

create or replace function public.pay_meeting(p_actor uuid, p_meeting uuid, p_students uuid[]) returns void language plpgsql as $$
declare
  m public.meetings;
  s public.settings;
  person record;
begin
  select * into m from public.meetings where id = p_meeting for update;
  if not found or m.status <> 'ended' or not m.counted or m.paid_at is not null then return; end if;
  if p_actor is not null and p_actor <> m.tutor_id then raise exception 'This is not your meeting'; end if;
  update public.meetings set paid_at = now() where id = p_meeting;
  perform public.log_event(p_actor, 'meeting.confirm', m.tutor_id, p_meeting, null, to_jsonb(p_students));
  select * into s from public.settings;

  for person in
    select user_id, role from (
      select unnest(p_students) as user_id, 'student' as role
      union all select m.tutor_id, 'tutor'
    ) paid order by user_id  -- same lock order everywhere, so two payouts cannot deadlock
  loop
    perform pg_advisory_xact_lock(hashtext(person.user_id::text));
    if person.role = 'tutor' and not exists (
      select 1 from public.profiles where id = person.user_id and tutor_status = 'approved'
    ) then continue; end if;
    -- a deactivated account earns nothing
    if not public.usable(person.user_id) then continue; end if;
    -- nobody can practise in two rooms at once: skip someone already paid for this same stretch of time
    if (select coalesce(sum(greatest(extract(epoch from
          least(coalesce(here.left_at, m.ended_at), coalesce(there.left_at, other.ended_at))
          - greatest(here.joined_at, there.joined_at)), 0)), 0)
        from public.attendance here
        join public.attendance there on there.user_id = here.user_id and there.meeting_id <> here.meeting_id
        join public.meetings other on other.id = there.meeting_id
        join public.ledger l on l.meeting_id = other.id and l.user_id = here.user_id and l.kind = 'earn'
        where here.meeting_id = p_meeting and here.user_id = person.user_id
          and here.joined_at is not null and there.joined_at is not null
       ) > 300  -- a few minutes of overlap is just leaving one room late
    then continue; end if;
    if (select count(*) from public.ledger l join public.meetings other on other.id = l.meeting_id
        where l.user_id = person.user_id and l.role = person.role and l.kind = 'earn'
          and (other.starts_at at time zone 'Asia/Ho_Chi_Minh')::date = (m.starts_at at time zone 'Asia/Ho_Chi_Minh')::date
       ) < s.daily_cap then
      insert into public.ledger (user_id, role, amount, kind, meeting_id)
      values (person.user_id, person.role,
              case person.role when 'tutor' then s.tutor_points else s.student_points end, 'earn', p_meeting);
      -- the weekly goal, once per week and role; the bonus belongs to this class, so reversing the class takes it too
      if public.week_classes(person.user_id, person.role, m.starts_at) >= 2 then
        insert into public.ledger (user_id, role, amount, kind, meeting_id, week)
        values (person.user_id, person.role,
                case person.role when 'tutor' then s.tutor_points else s.student_points end, 'bonus', p_meeting,
                date_trunc('week', m.starts_at at time zone 'Asia/Ho_Chi_Minh')::date)
        on conflict (user_id, role, week) where kind = 'bonus' do nothing;
      end if;
      -- warned for this very class before it was paid: take it straight back, so an appeal can return it
      if exists (select 1 from public.warnings w where w.user_id = person.user_id and w.meeting_id = p_meeting and w.removed_at is null) then
        perform public.reverse_earnings(person.user_id, p_meeting);
      end if;
    end if;
  end loop;
end $$;

create or replace function public.reverse_earnings(p_user uuid, p_meeting uuid) returns void language sql as $$
  insert into public.ledger (user_id, role, amount, kind, meeting_id)
  select p_user, role, -sum(amount)::int, 'correction', p_meeting
  from public.ledger where user_id = p_user and meeting_id = p_meeting and kind in ('earn', 'bonus', 'correction')
  group by role having sum(amount) > 0
$$;

/** Today's tick, for a challenge the app has checked. The 7th one gives a legendary item from the shop. */
create function public.tick(p_user uuid) returns jsonb language plpgsql as $$
declare
  today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  who public.profiles;
  prize public.items;
  total int;
begin
  -- the same lock as buy_item(), so two tabs cannot tick a day twice
  perform pg_advisory_xact_lock(hashtext(p_user::text));
  select * into who from public.profiles where id = p_user;
  if not found or who.tick_day >= today then return jsonb_build_object('counted', false, 'gift', null); end if;
  total := least(who.ticks + 1, 7);
  if total = 7 then
    select * into prize from public.items i
      where i.rarity = 'legendary' and i.active and i.type in ('avatar', 'frame', 'badge', 'hat')
        and (i.shop = 'student' or who.tutor_status = 'approved') and not public.shop_closed(p_user, i.shop)
        and not exists (select 1 from public.inventory v where v.user_id = p_user and v.item_id = i.id)
      order by random() limit 1;
    if found then
      insert into public.inventory (user_id, item_id) values (p_user, prize.id);
      perform public.log_event(p_user, 'gift.challenge', p_user, null, null, jsonb_build_object('item', prize.id));
      total := 0;
    end if;
  end if;
  update public.profiles set ticks = total, tick_day = today where id = p_user;
  return jsonb_build_object('counted', true, 'gift', case when prize.id is not null then to_jsonb(prize) end);
end $$;

revoke execute on function public.week_classes, public.pay_meeting, public.reverse_earnings, public.tick from public, anon, authenticated;
grant execute on function public.week_classes, public.pay_meeting, public.reverse_earnings, public.tick to service_role;
