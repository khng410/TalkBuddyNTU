-- Class requests: students ask for a class at one exact time and gather others; a tutor turns it into a class with everyone booked.
create table public.class_requests (
  id uuid primary key default gen_random_uuid(),
  language text not null,
  level text not null,
  topic text not null,
  starts_at timestamptz not null,
  -- null once the person who asked has left and others are still waiting
  asked_by uuid references public.profiles on delete set null,
  wanted_tutor uuid references public.profiles on delete set null,
  -- the class it became
  meeting_id uuid references public.meetings on delete cascade,
  created_at timestamptz not null default now()
);
create table public.request_people (
  request_id uuid not null references public.class_requests on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  primary key (request_id, user_id)
);
create index on public.class_requests (starts_at) where meeting_id is null;
create index on public.class_requests (asked_by);
create index on public.class_requests (wanted_tutor);
create index on public.class_requests (meeting_id);
create index on public.request_people (user_id);
alter table public.class_requests enable row level security;
alter table public.request_people enable row level security;
revoke all on public.class_requests, public.request_people from anon, authenticated;
grant all on public.class_requests, public.request_people to service_role;

alter table public.meetings add column requested boolean not null default false;
alter table public.signups add column from_request boolean not null default false;
alter table public.flags drop constraint flags_reason_check;
alter table public.flags add constraint flags_reason_check check (reason in ('tutor_late', 'late_cancel', 'student_no_show', 'late_release'));

create function public.vn_time(p_at timestamptz) returns text language sql stable as $$
  select to_char(p_at at time zone 'Asia/Ho_Chi_Minh', 'DD Mon YYYY HH24:MI')
$$;

/** Not yet hosted, and a tutor still has time: hosting closes 12 hours before the start. */
create function public.request_open(r public.class_requests) returns boolean language sql stable as $$
  select r.meeting_id is null and r.starts_at > now() + interval '12 hours'
$$;

/** A class this person is booked in or hosts that overlaps the hour from p_start. */
create function public.class_clash(p_user uuid, p_start timestamptz) returns boolean language sql stable as $$
  select exists (
    select 1 from public.meetings m
     where m.status in ('scheduled', 'live')
       and m.starts_at < p_start + interval '60 minutes' and m.starts_at + make_interval(mins => m.length_min) > p_start
       and (m.tutor_id = p_user or exists (select 1 from public.signups s where s.meeting_id = m.id and s.user_id = p_user and s.status = 'joined')))
$$;

/** Refuses someone who cannot promise that hour. One at a time per person, so two quick taps cannot both pass. */
create function public.require_free(p_user uuid, p_start timestamptz) returns void language plpgsql as $$
begin
  perform pg_advisory_xact_lock(hashtext('requests:' || p_user));
  if not public.usable(p_user) then raise exception 'This account cannot do this'; end if;
  if public.class_clash(p_user, p_start) then raise exception 'You already have a class at that time'; end if;
  if exists (select 1 from public.class_requests r join public.request_people p on p.request_id = r.id
              where p.user_id = p_user and public.request_open(r)
                and r.starts_at < p_start + interval '60 minutes' and r.starts_at + interval '60 minutes' > p_start) then
    raise exception 'You are already in a request for that time';
  end if;
end $$;

create function public.ask_class(p_user uuid, p_language text, p_level text, p_topic text, p_starts_at timestamptz, p_tutor uuid)
returns uuid language plpgsql as $$
declare made uuid;
begin
  if p_starts_at < now() + interval '24 hours' then raise exception 'Choose a time at least 24 hours from now, so a tutor can plan'; end if;
  if p_starts_at > now() + interval '30 days' then raise exception 'Choose a time in the next 30 days'; end if;
  perform public.require_free(p_user, p_starts_at);
  if (select count(*) from public.class_requests r where r.asked_by = p_user and public.request_open(r)) >= 2 then
    raise exception 'You already have 2 open requests. Leave one to ask for another.';
  end if;
  -- counted in the log, which outlives a request that is left again: each of these is an email
  if p_tutor is not null and (select count(*) from public.audit where subject_id = p_user and action = 'request.add'
                               and at > now() - interval '24 hours' and new ->> 'tutor' is not null) >= 3 then
    raise exception 'You can ask for a tutor by name 3 times a day. Choose “Any tutor” for now.';
  end if;
  if p_tutor is not null and (p_tutor = p_user or not public.usable(p_tutor)
     or not exists (select 1 from public.profiles where id = p_tutor and tutor_status = 'approved')
     or exists (select 1 from public.blocks where tutor_id = p_tutor and student_id = p_user)) then
    raise exception 'You cannot ask for this tutor. Choose another, or any tutor.';
  end if;
  insert into public.class_requests (language, level, topic, starts_at, asked_by, wanted_tutor)
    values (p_language, p_level, p_topic, p_starts_at, p_user, p_tutor) returning id into made;
  insert into public.request_people values (made, p_user);
  if p_tutor is not null then
    insert into public.emails (to_user, subject, body) values (p_tutor, 'A student asks for you: ' || p_topic,
      format(E'A student would like you to host a class.\n\nTopic: %s\nLanguage and level: %s, %s\nTime: %s (Vietnam time)\n\nYou can host it until %s: {site}/meetings/requests/%s\n\nIf you are not free, you do not need to do anything. Another tutor can take it.',
             p_topic, p_language, p_level, public.vn_time(p_starts_at), public.vn_time(p_starts_at - interval '12 hours'), made));
  end if;
  perform public.log_event(p_user, 'request.add', p_user, null, null,
    jsonb_build_object('request', made, 'topic', p_topic, 'starts_at', p_starts_at, 'tutor', p_tutor));
  return made;
end $$;

/** The request, locked, while it can still change. */
create function public.lock_request(p_request uuid) returns public.class_requests language plpgsql as $$
declare r public.class_requests;
begin
  select * into r from public.class_requests where id = p_request for update;
  if not found then raise exception 'This request is gone'; end if;
  if r.meeting_id is not null then raise exception 'A tutor has already taken this request'; end if;
  return r;
end $$;

create function public.join_request(p_user uuid, p_request uuid) returns void language plpgsql as $$
declare r public.class_requests := public.lock_request(p_request);
begin
  if exists (select 1 from public.request_people where request_id = p_request and user_id = p_user) then return; end if;
  if not public.request_open(r) then raise exception 'It is too late to join this request'; end if;
  perform public.require_free(p_user, r.starts_at);
  if (select count(*) from public.request_people where request_id = p_request) >= 7 then raise exception 'This request is full'; end if;
  insert into public.request_people values (p_request, p_user);
  perform public.log_event(p_user, 'request.join', p_user, null, null, jsonb_build_object('request', p_request));
end $$;

/** Leaving is free until a tutor hosts it. The last one out takes the request along. */
create function public.leave_request(p_user uuid, p_request uuid) returns void language plpgsql as $$
begin
  perform public.lock_request(p_request);
  delete from public.request_people where request_id = p_request and user_id = p_user;
  if not found then return; end if;
  if not exists (select 1 from public.request_people where request_id = p_request) then
    delete from public.class_requests where id = p_request;
  else
    update public.class_requests set asked_by = null where id = p_request and asked_by = p_user;
  end if;
  perform public.log_event(p_user, 'request.leave', p_user, null, null, jsonb_build_object('request', p_request));
end $$;

create function public.remove_request(p_actor uuid, p_request uuid) returns void language plpgsql as $$
declare r public.class_requests;
begin
  perform public.require_admin_level(p_actor);
  r := public.lock_request(p_request);
  if r.asked_by is not null then perform public.require_may_act_on(p_actor, r.asked_by); end if;
  delete from public.class_requests where id = p_request;
  perform public.log_event(p_actor, 'request.remove', r.asked_by, null, to_jsonb(r));
end $$;

/** Turns a request into a class. The lock lets only one tutor take it; class, seats and mails are saved together or not at all. */
create function public.host_request(p_tutor uuid, p_request uuid, p_about text, p_length int, p_seats int) returns uuid language plpgsql as $$
declare
  r public.class_requests := public.lock_request(p_request);
  made uuid;
  person uuid;
begin
  if not public.usable(p_tutor) or not exists (select 1 from public.profiles where id = p_tutor and tutor_status = 'approved') then
    raise exception 'Only an approved tutor can do this';
  end if;
  if not public.request_open(r) then raise exception 'It is too late to host this request: the class starts in less than 12 hours'; end if;
  -- one at a time for everyone involved, always in the same order: no second class or confirmed seat can slip in beside this one
  perform pg_advisory_xact_lock(hashtext('requests:' || u)) from
    (select user_id as u from public.request_people where request_id = p_request union select p_tutor order by 1) everyone;
  -- everyone in it is about to be booked, so not beside another class of the tutor's own
  if public.class_clash(p_tutor, r.starts_at) then raise exception 'You already have a class at that time'; end if;
  if (select count(*) from public.request_people where request_id = p_request and user_id <> p_tutor) > p_seats then
    raise exception 'Offer a seat to everyone who is waiting';
  end if;
  insert into public.meetings (tutor_id, topic, about, language, level, starts_at, length_min, seats, requested)
    values (p_tutor, r.topic, p_about, r.language, r.level, r.starts_at, p_length, p_seats, true) returning id into made;
  update public.class_requests set meeting_id = made where id = p_request;

  for person in select user_id from public.request_people where request_id = p_request and user_id <> p_tutor loop
    if public.usable(person) and not public.class_clash(person, r.starts_at)
       and not exists (select 1 from public.blocks where tutor_id = p_tutor and student_id = person) then
      insert into public.signups (meeting_id, user_id, status, confirmed_at, from_request) values (made, person, 'joined', now(), true);
      insert into public.emails (to_user, subject, body) values (person, 'You are booked: ' || r.topic,
        format(E'A tutor is hosting the class you asked for, and you have a seat.\n\n%s\n%s (Vietnam time)\n{site}/meetings/%s\n\nCannot come? Give up your seat on that page before %s. After that, or if you do not come, you get a flag. Three flags in a month close your shop for 30 days.',
               r.topic, public.vn_time(r.starts_at), made, public.vn_time(r.starts_at - interval '6 hours')));
      perform public.log_event(p_tutor, 'booking.request', person, made);
    else
      insert into public.emails (to_user, subject, body) values (person, 'No seat for you: ' || r.topic,
        format(E'A tutor is hosting the class you asked for on %s (Vietnam time), but you were not booked. You may already have another class then, or this tutor cannot take you.\n\nSee other classes and requests: {site}/meetings',
               public.vn_time(r.starts_at)));
    end if;
  end loop;
  perform public.log_event(p_tutor, 'request.host', r.asked_by, made, null, jsonb_build_object('request', p_request));
  return made;
end $$;

/** An automatic flag on a seat that came from a request, with one mail that says why. */
create function public.flag_requested_seat(p_user uuid, p_meeting uuid, p_reason text) returns void language plpgsql as $$
begin
  if exists (select 1 from public.flags where user_id = p_user and meeting_id = p_meeting and role = 'student') then return; end if;
  perform public.add_flag(p_user, 'student', p_meeting, p_reason);
  insert into public.emails (to_user, subject, body)
    select p_user, 'You got a flag: ' || m.topic,
      format(E'You got a flag for the class "%s" on %s (Vietnam time).\nReason: %s\n\nThree flags in a month close your shop for 30 days. If this is a mistake, write to us: the address is at the bottom of {site}',
             m.topic, public.vn_time(m.starts_at),
             case p_reason when 'late_release' then 'you gave up your seat less than 6 hours before the start' else 'you had a seat and did not come' end)
    from public.meetings m where m.id = p_meeting;
end $$;

/** Gives up a seat; a late one that came from a request is flagged in the same step. A 'removed' row stays, so it cannot be undone by leaving. */
create function public.withdraw_booking(p_user uuid, p_meeting uuid) returns void language plpgsql as $$
declare
  m public.meetings;
  mine public.signups;
begin
  select * into m from public.meetings where id = p_meeting for update;
  delete from public.signups where meeting_id = p_meeting and user_id = p_user and status in ('held', 'joined') returning * into mine;
  if mine.user_id is null then return; end if;
  perform public.log_event(p_user, 'booking.release', p_user, p_meeting);
  if mine.from_request and m.status in ('scheduled', 'live') and now() > m.starts_at - interval '6 hours'
     and not exists (select 1 from public.attendance where meeting_id = p_meeting and user_id = p_user)
     -- came, but the tutor had locked the room
     and not exists (select 1 from public.audit where action = 'room.shut_out' and meeting_id = p_meeting and subject_id = p_user) then
    perform public.flag_requested_seat(p_user, p_meeting, 'late_release');
  end if;
end $$;

-- Ends the class. Points wait for the tutor's ticks. A requested seat nobody came for is flagged, once the class ran 15 minutes.
-- p_flag_absent: the tutor taught for 15 minutes and the video server was asked who is here, so nobody is blamed for a class
-- that broke off or a message that got lost.
drop function public.close_meeting(uuid, boolean, timestamptz);
create function public.close_meeting(p_meeting uuid, p_counts boolean, p_ended_at timestamptz, p_flag_absent boolean default false) returns void language plpgsql as $$
declare
  m public.meetings;
  absent uuid;
begin
  update public.meetings set status = 'ended', counted = p_counts, ended_at = p_ended_at
    where id = p_meeting and status not in ('ended', 'cancelled') returning * into m;
  if m.id is null or not p_flag_absent or p_ended_at < m.starts_at + interval '15 minutes' then return; end if;
  for absent in
    select s.user_id from public.signups s
     where s.meeting_id = p_meeting and s.status = 'joined' and s.from_request
       and not exists (select 1 from public.attendance a where a.meeting_id = p_meeting and a.user_id = s.user_id)
       -- came, but the tutor had locked the room
       and not exists (select 1 from public.audit l where l.action = 'room.shut_out' and l.meeting_id = p_meeting and l.subject_id = s.user_id)
  loop
    perform public.flag_requested_seat(absent, p_meeting, 'student_no_show');
  end loop;
end $$;

/** A class that is cancelled proves nothing about those who gave up their seat: their late-release flags go, and they are told. */
create function public.drop_late_flags() returns trigger language plpgsql as $$
begin
  with gone as (
    update public.flags set removed_at = now() where meeting_id = new.id and reason = 'late_release' and removed_at is null returning user_id
  )
  insert into public.emails (to_user, subject, body)
    select user_id, 'Your flag is removed: ' || new.topic,
      'The class you gave up your seat in was cancelled, so your flag for it is removed.' from gone;
  return null;
end $$;
create trigger drop_late_flags after update of status on public.meetings
  for each row when (new.status = 'cancelled' and old.status <> 'cancelled' and new.requested) execute function public.drop_late_flags();

-- As in 0010, and: not beside a class that came from a request, where not coming brings a flag.
create or replace function public.confirm_booking(p_user uuid, p_meeting uuid) returns void language plpgsql as $$
declare
  m public.meetings;
  mine public.signups;
begin
  select * into m from public.meetings where id = p_meeting for update;
  perform pg_advisory_xact_lock(hashtext('requests:' || p_user));
  select * into mine from public.signups where meeting_id = p_meeting and user_id = p_user;
  if mine.status = 'joined' then return; end if;
  if mine.status is distinct from 'held' then raise exception 'You have no seat held for this class'; end if;
  if m.status not in ('scheduled', 'live') then raise exception 'This meeting is closed'; end if;
  if mine.hold_expires_at <= now() then raise exception 'Your 10 minutes ran out. Book again.'; end if;
  if exists (select 1 from public.signups s join public.meetings o on o.id = s.meeting_id
              where s.user_id = p_user and s.status = 'joined' and s.from_request and o.status in ('scheduled', 'live')
                and o.starts_at < m.starts_at + make_interval(mins => m.length_min)
                and o.starts_at + make_interval(mins => o.length_min) > m.starts_at) then
    raise exception 'A class you asked for is at the same time, and you have a seat in it. Give up that seat first.';
  end if;
  update public.signups set status = 'joined', hold_expires_at = null, confirmed_at = now() where meeting_id = p_meeting and user_id = p_user;
  perform public.log_event(p_user, 'booking.confirm', p_user, p_meeting);
end $$;

create or replace function public.release_account(p_user uuid) returns void language plpgsql as $$
declare waiting uuid;
begin
  -- first: a request being hosted right now is waited for, and the seat it gives is dropped below
  for waiting in
    select r.id from public.class_requests r join public.request_people p on p.request_id = r.id
     where p.user_id = p_user and r.meeting_id is null order by r.id for update of r
  loop
    perform public.leave_request(p_user, waiting);
  end loop;
  delete from public.signups s using public.meetings m
    where s.meeting_id = m.id and s.user_id = p_user and m.status = 'scheduled';
  update public.signups s set status = 'removed' from public.meetings m
    where s.meeting_id = m.id and s.user_id = p_user and m.status = 'live';
  perform public.cancel_all_hosted(p_user, 'The tutor is no longer available');
end $$;

do $$
declare f text;
begin
  foreach f in array array['vn_time', 'request_open', 'class_clash', 'require_free', 'ask_class', 'lock_request', 'join_request', 'leave_request',
    'remove_request', 'host_request', 'flag_requested_seat', 'withdraw_booking', 'close_meeting', 'release_account',
    'drop_late_flags', 'confirm_booking']
  loop
    execute format('revoke execute on function public.%I from public, anon, authenticated', f);
    execute format('grant execute on function public.%I to service_role', f);
  end loop;
end $$;
