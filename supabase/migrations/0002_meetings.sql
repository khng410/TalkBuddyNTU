create table public.meetings (
  id uuid primary key default gen_random_uuid(),
  tutor_id uuid not null references public.profiles on delete cascade,
  topic text not null,
  language text not null,
  level text not null,
  starts_at timestamptz not null,
  length_min int not null check (length_min between 30 and 60),
  seats int not null check (seats between 3 and 7),
  status text not null default 'scheduled' check (status in ('scheduled', 'live', 'ended', 'cancelled')),
  locked boolean not null default false,
  screen_share boolean not null default false,
  counted boolean not null default false,
  ended_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.signups (
  meeting_id uuid not null references public.meetings on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  status text not null default 'joined' check (status in ('joined', 'removed')),
  primary key (meeting_id, user_id)
);

create table public.blocks (
  tutor_id uuid not null references public.profiles on delete cascade,
  student_id uuid not null references public.profiles on delete cascade,
  primary key (tutor_id, student_id)
);

alter table public.meetings enable row level security;
alter table public.signups enable row level security;
alter table public.blocks enable row level security;
revoke all on public.meetings, public.signups, public.blocks from anon, authenticated;
grant all on public.meetings, public.signups, public.blocks to service_role;

-- Errors raised here (code P0001) are shown to the person as written.
create function public.sign_up(p_user uuid, p_meeting uuid) returns void language plpgsql as $$
declare m public.meetings;
begin
  -- the row lock makes two people taking the last seat wait for each other
  select * into m from public.meetings where id = p_meeting for update;
  if not found or m.status not in ('scheduled', 'live') or m.starts_at + make_interval(mins => m.length_min) < now() then
    raise exception 'This meeting is closed';
  end if;
  if m.tutor_id = p_user then raise exception 'This is your own meeting'; end if;
  if exists (select 1 from public.blocks where tutor_id = m.tutor_id and student_id = p_user) then
    raise exception 'You cannot join this tutor''s meetings';
  end if;
  if exists (select 1 from public.signups where meeting_id = p_meeting and user_id = p_user) then
    if exists (select 1 from public.signups where meeting_id = p_meeting and user_id = p_user and status = 'removed') then
      raise exception 'You were removed from this meeting';
    end if;
    return;
  end if;
  if (select count(*) from public.signups where meeting_id = p_meeting and status = 'joined') >= m.seats then
    raise exception 'This meeting is full';
  end if;
  insert into public.signups (meeting_id, user_id) values (p_meeting, p_user);
end $$;

revoke execute on function public.sign_up from public, anon, authenticated;
grant execute on function public.sign_up to service_role;
