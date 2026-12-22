-- Events that owners announce on the Events page. A new table only, so the version of the site already online keeps working.
create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  body text not null check (char_length(body) between 1 and 2000),
  starts_on date not null,
  ends_on date not null check (ends_on >= starts_on),
  created_at timestamptz not null default now()
);
alter table public.events enable row level security;
grant all on public.events to service_role;
