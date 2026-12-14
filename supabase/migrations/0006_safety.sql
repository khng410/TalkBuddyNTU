create table public.ratings (
  meeting_id uuid not null references public.meetings on delete cascade,
  student_id uuid not null references public.profiles on delete cascade,
  stars int not null check (stars between 1 and 5),
  comment text not null default '',
  primary key (meeting_id, student_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings on delete cascade,
  tutor_id uuid not null references public.profiles on delete cascade,
  student_id uuid not null references public.profiles on delete cascade,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now()
);

alter table public.ratings enable row level security;
alter table public.reports enable row level security;
revoke all on public.ratings, public.reports from anon, authenticated;
grant all on public.ratings, public.reports to service_role;
