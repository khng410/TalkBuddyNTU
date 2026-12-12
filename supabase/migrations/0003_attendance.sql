-- One row per LiveKit connection. joined_at or left_at may be missing while webhooks are in flight.
create table public.attendance (
  participant_sid text primary key,
  meeting_id uuid not null references public.meetings on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  joined_at timestamptz,
  left_at timestamptz
);
create index on public.attendance (meeting_id, user_id);
alter table public.attendance enable row level security;
revoke all on public.attendance from anon, authenticated;
grant all on public.attendance to service_role;
