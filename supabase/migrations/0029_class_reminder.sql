-- A reminder email about 10 minutes before a class, to the tutor and to each confirmed student, unless they switched it off.
-- reminded_at is per class, so nobody is mailed twice; a new start time clears it, so the reminder follows the new time.
alter table public.meetings add column reminded_at timestamptz;
alter table public.profiles add column remind_by_email boolean not null default true;

create function public.rearm_reminder() returns trigger language plpgsql as $$
begin
  new.reminded_at := null;
  return new;
end $$;

create trigger meetings_rearm_reminder before update of starts_at on public.meetings
  for each row when (old.starts_at is distinct from new.starts_at) execute function public.rearm_reminder();

-- Marks the classes that are due and queues their mails in one statement, so a crash cannot send twice or never.
-- A class made less than 10 minutes before its start is skipped: everyone who found it is looking at it already.
-- 'live' counts too: a tutor who entered early must not stop the students being reminded. Returns the number of mails queued.
create function public.queue_reminders() returns int language sql as $$
  with due as (
    update public.meetings set reminded_at = now()
     where reminded_at is null and status in ('scheduled', 'live')
       and starts_at > now() and starts_at <= now() + interval '10 minutes'
       and created_at <= starts_at - interval '10 minutes'
    returning id, tutor_id, topic, starts_at
  ), mails as (
    insert into public.emails (to_user, subject, body)
    select d.tutor_id, 'Your class starts soon: ' || d.topic,
           format(E'Your class "%s" starts at %s (Vietnam time).\n\nEnter the room: {site}/meetings/%s/room\n\nDo not want these emails? Turn them off on your profile page: {site}/profile',
                  d.topic, to_char(d.starts_at at time zone 'Asia/Ho_Chi_Minh', 'DD Mon YYYY HH24:MI'), d.id)
      from due d
      join public.profiles t on t.id = d.tutor_id and t.remind_by_email
    union all
    select s.user_id, 'Your class starts soon: ' || d.topic,
           format(E'Your class "%s" starts at %s (Vietnam time).\n\nEnter the room: {site}/meetings/%s/room\n\nDo not want these emails? Turn them off on your profile page: {site}/profile',
                  d.topic, to_char(d.starts_at at time zone 'Asia/Ho_Chi_Minh', 'DD Mon YYYY HH24:MI'), d.id)
      from due d
      join public.signups s on s.meeting_id = d.id and s.status = 'joined'
      join public.profiles p on p.id = s.user_id and p.remind_by_email
    returning 1
  )
  select count(*)::int from mails
$$;

-- only the server (service role) runs it, like the other functions that act for the whole site
revoke execute on function public.queue_reminders from public, anon, authenticated;
grant execute on function public.queue_reminders to service_role;
