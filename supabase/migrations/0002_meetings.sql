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
