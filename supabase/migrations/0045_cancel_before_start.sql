-- As in 0012, but the tutor's emergency form works until the start, also when the tutor is already in the room (which opens
-- 10 minutes early and makes the class live). "End class" is refused until then, so this is the way out: with the flag and the emails.
create or replace function public.cancel_meeting(p_actor uuid, p_meeting uuid, p_kind text, p_reason text, p_flag uuid[] default '{}')
returns void language plpgsql as $$
declare
  m public.meetings;
  minute15 timestamptz;
  confirmed int;
  on_time int;
  student uuid;
  why text := left(trim(coalesce(p_reason, '')), 500);
begin
  select * into m from public.meetings where id = p_meeting for update;
  if not found or m.status not in ('scheduled', 'live') then
    if p_kind in ('late', 'account') then return; end if;
    raise exception 'This meeting is over';
  end if;
  if p_kind in ('emergency', 'turnout') then
    if m.tutor_id <> p_actor then raise exception 'This is not your meeting'; end if;
  elsif p_kind = 'admin' then
    perform public.require_may_act_on(p_actor, m.tutor_id);
  end if;
  if why = '' then raise exception 'Give a reason'; end if;
  if p_kind = 'emergency' and m.status <> 'scheduled' and now() >= m.starts_at then raise exception 'The class has already started'; end if;

  if p_kind = 'turnout' then
    minute15 := m.starts_at + interval '15 minutes';
    if now() < minute15 then raise exception 'Turnout is judged from minute 15'; end if;
    if now() > m.starts_at + interval '30 minutes' then raise exception 'This can only be done in the first 30 minutes'; end if;
    select count(*), count(*) filter (where exists (
        select 1 from public.attendance a where a.meeting_id = m.id and a.user_id = s.user_id and a.joined_at <= minute15))
      into confirmed, on_time
      from public.signups s where s.meeting_id = m.id and s.status = 'joined' and coalesce(s.confirmed_at, '-infinity') <= minute15;
    if confirmed = 0 or on_time::numeric >= 0.7 * confirmed then
      raise exception 'At least 70%% of the students arrived';
    end if;
    foreach student in array p_flag loop
      if not exists (select 1 from public.signups where meeting_id = m.id and user_id = student and status = 'joined'
                     and coalesce(confirmed_at, '-infinity') <= minute15) then
        raise exception 'You can only flag a student who had booked by minute 15';
      end if;
      if exists (select 1 from public.attendance where meeting_id = m.id and user_id = student and joined_at <= minute15) then
        raise exception 'You cannot flag this student, they did arrive in time';
      end if;
    end loop;
  end if;

  update public.meetings set status = 'cancelled', cancel_reason = why where id = m.id;
  insert into public.emails (to_user, subject, body)
    select s.user_id, 'Class cancelled: ' || m.topic,
      format(E'The class "%s" on %s (Vietnam time) was cancelled.\nReason: %s', m.topic,
             to_char(m.starts_at at time zone 'Asia/Ho_Chi_Minh', 'DD Mon YYYY HH24:MI'), why)
    from public.signups s where s.meeting_id = m.id and s.status = 'joined';

  if p_kind = 'late' then
    perform public.add_flag(m.tutor_id, 'tutor', m.id, 'tutor_late');
  elsif p_kind = 'emergency' and m.starts_at - now() < interval '12 hours' then
    perform public.add_flag(m.tutor_id, 'tutor', m.id, 'late_cancel', p_actor);
  elsif p_kind = 'turnout' then
    foreach student in array p_flag loop
      perform public.add_flag(student, 'student', m.id, 'student_no_show', p_actor);
    end loop;
  end if;
  perform public.log_event(p_actor, 'meeting.cancel', m.tutor_id, m.id, null, to_jsonb(p_kind), why);
end $$;
