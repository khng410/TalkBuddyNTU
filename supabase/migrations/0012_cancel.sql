alter table public.meetings add column cancel_reason text;

-- Outbox: queued in the same transaction as what caused it, sent by the cron.
create table public.emails (
  id bigint generated always as identity primary key,
  to_user uuid not null references public.profiles on delete cascade,
  subject text not null,
  body text not null,
  created_at timestamptz not null default now(),
  claimed_at timestamptz,
  attempts int not null default 0,
  sent_at timestamptz
);
alter table public.emails enable row level security;
revoke all on public.emails from anon, authenticated;
grant all on public.emails to service_role;

/** Hands each unsent email to one caller only; a failed one is offered again after an hour. */
create function public.claim_emails(p_limit int) returns setof public.emails language sql as $$
  update public.emails set claimed_at = now(), attempts = attempts + 1
  where id in (
    select id from public.emails
    where sent_at is null and attempts < 48 and (claimed_at is null or claimed_at < now() - interval '1 hour')
    order by id limit p_limit for update skip locked
  )
  returning *
$$;

-- kind: 'emergency' and 'turnout' by the tutor, 'admin' by an admin, 'late' and 'account' by the system.
create function public.cancel_meeting(p_actor uuid, p_meeting uuid, p_kind text, p_reason text, p_flag uuid[] default '{}')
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
  if p_kind = 'emergency' and m.status <> 'scheduled' then raise exception 'The class has already started'; end if;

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

create function public.cancel_all_hosted(p_tutor uuid, p_reason text) returns void language plpgsql as $$
declare id uuid;
begin
  for id in select meetings.id from public.meetings where tutor_id = p_tutor and status = 'scheduled' order by 1 loop
    perform public.cancel_meeting(null, id, 'account', p_reason);
  end loop;
end $$;

create or replace function public.set_tutor_status(p_actor uuid, p_target uuid, p_status text) returns void language plpgsql as $$
declare before text;
begin
  perform public.require_may_act_on(p_actor, p_target);
  if p_actor = p_target and p_status = 'approved' then raise exception 'You cannot approve your own application'; end if;
  select tutor_status into before from public.profiles where id = p_target for update;
  update public.profiles set tutor_status = p_status where id = p_target;
  if p_status <> 'approved' then perform public.cancel_all_hosted(p_target, 'The tutor is no longer available'); end if;
  perform public.log_event(p_actor, 'tutor.status', p_target, null, to_jsonb(before), to_jsonb(p_status));
end $$;

create or replace function public.set_active(p_actor uuid, p_target uuid, p_value boolean) returns void language plpgsql as $$
begin
  perform pg_advisory_xact_lock(hashtext('admin-levels'));
  perform public.require_may_act_on(p_actor, p_target);
  if p_actor = p_target then raise exception 'You cannot change your own account status, ask another admin to do it for yourself'; end if;
  update public.profiles set is_active = p_value where id = p_target;
  if not p_value then
    delete from public.signups s using public.meetings m
      where s.meeting_id = m.id and s.user_id = p_target and m.status = 'scheduled';
    update public.signups s set status = 'removed' from public.meetings m
      where s.meeting_id = m.id and s.user_id = p_target and m.status = 'live';
    perform public.cancel_all_hosted(p_target, 'The tutor is no longer available');
  end if;
  perform public.log_event(p_actor, 'account.active', p_target, null, to_jsonb(not p_value), to_jsonb(p_value));
end $$;

revoke execute on function public.claim_emails, public.cancel_meeting, public.cancel_all_hosted from public, anon, authenticated;
grant execute on function public.claim_emails, public.cancel_meeting, public.cancel_all_hosted to service_role;
