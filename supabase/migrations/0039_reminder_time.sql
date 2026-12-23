-- Each person chooses how long before a class the reminder comes: 10, 30 or 60 minutes (remind_by_email stays the on/off switch).
-- So "sent" is kept per person: meetings.reminded_at is now the tutor's mark, signups.reminded_at each student's.
alter table public.profiles add column remind_minutes int not null default 10 check (remind_minutes in (10, 30, 60));
alter table public.signups add column reminded_at timestamptz;

-- classes already reminded: nobody is mailed again
update public.signups s set reminded_at = m.reminded_at from public.meetings m where m.id = s.meeting_id and m.reminded_at is not null;

create or replace function public.rearm_reminder() returns trigger language plpgsql as $$
begin
  new.reminded_at := null;
  update public.signups set reminded_at = null where meeting_id = new.id and reminded_at is not null;
  return new;
end $$;

-- Marks the people who are due and queues their mails in one statement, so a crash cannot send twice or never.
-- Someone who booked (or made the class) after their own time had passed is reminded 10 minutes before instead; within the last
-- 10 minutes they get none, as they are looking at the class already.
-- 'live' counts too: a tutor who entered early must not stop the students being reminded. Returns the number of mails queued.
create or replace function public.queue_reminders() returns int language sql as $$
  -- locked first, so a class being moved or cancelled right now is waited for and read as it then is
  with soon as materialized (
    select * from public.meetings
     where status in ('scheduled', 'live') and starts_at > now() and starts_at <= now() + interval '60 minutes'
       for no key update
  ), tutors as (
    update public.meetings m set reminded_at = now()
      from soon, public.profiles p
     where m.id = soon.id and p.id = soon.tutor_id and p.remind_by_email and m.reminded_at is null
       and soon.starts_at <= now() + make_interval(mins =>
             case when soon.created_at <= soon.starts_at - make_interval(mins => p.remind_minutes) then p.remind_minutes else 10 end)
       and soon.created_at <= soon.starts_at - interval '10 minutes'
    returning soon.id, soon.tutor_id as to_user, soon.topic, soon.starts_at
  ), students as (
    update public.signups s set reminded_at = now()
      from soon, public.profiles p
     where s.meeting_id = soon.id and p.id = s.user_id and p.remind_by_email
       and s.reminded_at is null and s.status = 'joined'
       and soon.starts_at <= now() + make_interval(mins =>
             case when coalesce(s.confirmed_at, '-infinity') <= soon.starts_at - make_interval(mins => p.remind_minutes) then p.remind_minutes else 10 end)
       and coalesce(s.confirmed_at, '-infinity') <= soon.starts_at - interval '10 minutes'
    returning soon.id, s.user_id as to_user, soon.topic, soon.starts_at
  ), mails as (
    insert into public.emails (to_user, subject, body)
    select d.to_user, 'Your class starts soon: ' || d.topic,
           format(E'Your class "%s" starts at %s (Vietnam time).\n\nEnter the room: {site}/meetings/%s/room\n\nChange the time of these emails or turn them off in your settings: {site}/settings',
                  d.topic, to_char(d.starts_at at time zone 'Asia/Ho_Chi_Minh', 'DD Mon YYYY HH24:MI'), d.id)
      from (select * from tutors union all select * from students) d
    returning 1
  )
  select count(*)::int from mails
$$;

revoke execute on function public.queue_reminders from public, anon, authenticated;
grant execute on function public.queue_reminders to service_role;
