alter table public.meetings add column paid_at timestamptz;
update public.meetings set paid_at = ended_at where status = 'ended';

drop function public.award;

-- Ends the class. Points wait for the tutor's ticks.
create function public.close_meeting(p_meeting uuid, p_counts boolean, p_ended_at timestamptz) returns void language sql as $$
  update public.meetings set status = 'ended', counted = p_counts, ended_at = p_ended_at
  where id = p_meeting and status not in ('ended', 'cancelled')
$$;

/** p_actor null: the 24-hour automatic run. Pays once, however often it is called. */
create function public.pay_meeting(p_actor uuid, p_meeting uuid, p_students uuid[]) returns void language plpgsql as $$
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
      -- warned for this very class before it was paid: take it straight back, so an appeal can return it
      if exists (select 1 from public.warnings w where w.user_id = person.user_id and w.meeting_id = p_meeting and w.removed_at is null) then
        perform public.reverse_earnings(person.user_id, p_meeting);
      end if;
    end if;
  end loop;
end $$;

revoke execute on function public.close_meeting, public.pay_meeting from public, anon, authenticated;
grant execute on function public.close_meeting, public.pay_meeting to service_role;
