create table public.settings (
  id boolean primary key default true check (id),
  student_points int not null default 10 check (student_points >= 0),
  tutor_points int not null default 20 check (tutor_points >= 0),
  daily_cap int not null default 2 check (daily_cap >= 0)
);
insert into public.settings default values;

-- Deleting a person with entries is refused: the history is what the university will be shown.
create table public.ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles,
  role text not null check (role in ('student', 'tutor')),
  amount int not null,
  kind text not null check (kind in ('earn', 'spend', 'correction')),
  meeting_id uuid references public.meetings,
  item_id uuid,
  created_at timestamptz not null default now()
);
create unique index ledger_one_earn on public.ledger (meeting_id, user_id, role) where kind = 'earn';
create index on public.ledger (user_id, role);

create function public.ledger_is_append_only() returns trigger language plpgsql as $$
begin
  raise exception 'The ledger is append-only; add a correction entry instead';
end $$;
create trigger ledger_append_only before update or delete on public.ledger
  for each row execute function public.ledger_is_append_only();

alter table public.settings enable row level security;
alter table public.ledger enable row level security;
revoke all on public.settings, public.ledger from anon, authenticated;
grant select, update on public.settings to service_role;
grant select, insert on public.ledger to service_role;
