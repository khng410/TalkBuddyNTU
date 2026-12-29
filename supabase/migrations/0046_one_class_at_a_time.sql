-- A tutor's class is made and changed in one place: never beside another class of theirs, and a new time is mailed to the students.
-- And one spin of the wheel is paid once, however often it is asked for.

/** A class this person is booked in or hosts that overlaps the time from p_start; p_not is the class being moved itself. */
drop function public.class_clash(uuid, timestamptz);
create function public.class_clash(p_user uuid, p_start timestamptz, p_minutes int default 60, p_not uuid default null) returns boolean language sql stable as $$
  select exists (
    select 1 from public.meetings m
     where m.status in ('scheduled', 'live') and m.id is distinct from p_not
       and m.starts_at < p_start + make_interval(mins => p_minutes) and m.starts_at + make_interval(mins => m.length_min) > p_start
       and (m.tutor_id = p_user or exists (select 1 from public.signups s where s.meeting_id = m.id and s.user_id = p_user and s.status = 'joined')))
$$;

/** Makes a class (p_class null) or changes one. The app has checked the values; whatever p_row leaves out stays. */
create function public.save_class(p_tutor uuid, p_class uuid, p_row jsonb) returns uuid language plpgsql as $$
declare
  m public.meetings;
  n public.meetings;
  made uuid;
begin
  if p_class is not null then
    -- the row first, then the person, as confirm_booking() does; the row lock also keeps bookings out while the seats are counted
    select * into m from public.meetings where id = p_class and tutor_id = p_tutor for update;
    if not found then raise exception 'This is not your class'; end if;
    if m.status <> 'scheduled' then raise exception 'This class has already started or is closed'; end if;
  end if;
  perform pg_advisory_xact_lock(hashtext('requests:' || p_tutor));
  n := jsonb_populate_record(m, p_row);
  -- only when it takes up new time: two classes that already clash can still have their text changed, or be made shorter
  if (p_class is null or n.starts_at <> m.starts_at or n.length_min > m.length_min)
     and public.class_clash(p_tutor, n.starts_at, n.length_min, p_class) then
    raise exception 'You already have a class at that time';
  end if;

  if p_class is null then
    insert into public.meetings (tutor_id, topic, about, language, level, starts_at, length_min, seats, questions)
      values (p_tutor, n.topic, n.about, n.language, n.level, n.starts_at, n.length_min, n.seats, coalesce(n.questions, '[]')) returning id into made;
    return made;
  end if;

  if public.seats_taken(p_class) > n.seats then raise exception 'More students than that have already signed up'; end if;
  update public.meetings set topic = n.topic, about = n.about, language = n.language, level = n.level, starts_at = n.starts_at,
    length_min = n.length_min, seats = n.seats, questions = n.questions where id = p_class;
  if n.starts_at <> m.starts_at then
    insert into public.emails (to_user, subject, body)
      select s.user_id, 'New time: ' || n.topic,
        format(E'Your tutor moved this class.\n\n%s\nNew time: %s (Vietnam time)\nBefore: %s\n{site}/meetings/%s\n\nCannot come at the new time? Give up your seat on that page, so that someone else can have it.',
               n.topic, public.vn_time(n.starts_at), public.vn_time(m.starts_at), p_class)
      from public.signups s where s.meeting_id = p_class and (s.status = 'joined' or (s.status = 'held' and s.hold_expires_at > now()));
  end if;
  return p_class;
end $$;

/** What each spin gave, for a day: a browser that lost the answer asks again with the same key. */
create table public.spins (
  user_id uuid not null references public.profiles on delete cascade,
  key uuid not null,
  result jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.spins enable row level security;
revoke all on public.spins from anon, authenticated;
grant all on public.spins to service_role;

create function public.spin(p_user uuid, p_role text, p_key uuid) returns jsonb language plpgsql as $$
declare given jsonb;
begin
  -- the lock spin() takes too: the second of two at once waits here and then finds the first one's prize
  perform pg_advisory_xact_lock(hashtext(p_user::text));
  select result into given from public.spins where user_id = p_user and key = p_key;
  if found then return given; end if;
  given := public.spin(p_user, p_role);
  delete from public.spins where user_id = p_user and created_at < now() - interval '1 day';
  insert into public.spins (user_id, key, result) values (p_user, p_key, given);
  return given;
end $$;

revoke execute on function public.class_clash(uuid, timestamptz, int, uuid), public.save_class(uuid, uuid, jsonb), public.spin(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.class_clash(uuid, timestamptz, int, uuid), public.save_class(uuid, uuid, jsonb), public.spin(uuid, text, uuid) to service_role;
