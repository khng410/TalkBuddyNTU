-- One thread through a class: questions to prepare, a turn one can pass or ask for help on, practice afterwards.
-- Only new columns, so the code that is live before this release keeps working.
alter table public.meetings
  add column questions jsonb not null default '[]',
  add column turn_at timestamptz,
  add column turn_sign text check (turn_sign in ('help', 'pass'));

alter table public.signups add column practised_at timestamptz;
