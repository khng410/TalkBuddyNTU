-- A win someone chose to share: the random id is its public address. Deleting the row takes the page down.
create table public.shares (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  item_id uuid not null references public.items on delete cascade,
  win text not null check (win in ('wheel', 'challenge', 'streak')),
  show_name boolean not null default false,
  show_avatar boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, item_id)
);
alter table public.shares enable row level security;
revoke all on public.shares from anon, authenticated;
grant all on public.shares to service_role;
