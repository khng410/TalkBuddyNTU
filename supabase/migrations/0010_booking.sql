alter table public.signups drop constraint signups_status_check;
alter table public.signups add constraint signups_status_check check (status in ('held', 'joined', 'removed'));
alter table public.signups add column hold_expires_at timestamptz;
alter table public.signups add column confirmed_at timestamptz;
-- one hold per student; expired ones are deleted before a new one is made
create unique index signups_one_hold on public.signups (user_id) where status = 'held';

drop function public.sign_up;

/** Seats taken: confirmed, plus holds that have not run out. */
create function public.seats_taken(p_meeting uuid) returns int language sql stable as $$
  select count(*)::int from public.signups
  where meeting_id = p_meeting and (status = 'joined' or (status = 'held' and hold_expires_at > now()))
$$;

create function public.has_priority(p_user uuid) returns boolean language sql stable as $$
  select exists (select 1 from public.inventory v join public.items i on i.id = v.item_id
                 where v.user_id = p_user and i.type = 'priority_booking')
$$;

-- One short transaction that locks only this meeting: no deadlock between bookings.
create function public.book(p_user uuid, p_meeting uuid) returns timestamptz language plpgsql as $$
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
     and exists (select 1 from public.items where type = 'priority_booking' and active)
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

create function public.confirm_booking(p_user uuid, p_meeting uuid) returns void language plpgsql as $$
declare
  m public.meetings;
  mine public.signups;
begin
  select * into m from public.meetings where id = p_meeting for update;
  select * into mine from public.signups where meeting_id = p_meeting and user_id = p_user;
  if mine.status = 'joined' then return; end if;
  if mine.status is distinct from 'held' then raise exception 'You have no seat held for this class'; end if;
  if m.status not in ('scheduled', 'live') then raise exception 'This meeting is closed'; end if;
  if mine.hold_expires_at <= now() then raise exception 'Your 10 minutes ran out. Book again.'; end if;
  update public.signups set status = 'joined', hold_expires_at = null, confirmed_at = now() where meeting_id = p_meeting and user_id = p_user;
  perform public.log_event(p_user, 'booking.confirm', p_user, p_meeting);
end $$;

revoke execute on function public.seats_taken, public.has_priority, public.book, public.confirm_booking from public, anon, authenticated;
grant execute on function public.seats_taken, public.has_priority, public.book, public.confirm_booking to service_role;
