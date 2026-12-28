-- A letter from Gió, one a week for a student who opens it. Only additions, so the version already online keeps working.
-- letter_ai: may the AI read this person's classes? null means they were not asked yet.
alter table public.profiles add column letter_ai boolean;

create table public.letters (
  user_id uuid not null references public.profiles on delete cascade,
  week date not null,
  body jsonb not null,
  by_ai boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, week)
);
alter table public.letters enable row level security;
revoke all on public.letters from anon, authenticated;
grant all on public.letters to service_role;
