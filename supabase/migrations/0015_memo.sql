create table public.chat (
  id bigint generated always as identity primary key,
  meeting_id uuid not null references public.meetings on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  at timestamptz not null default now(),
  text text not null check (char_length(text) between 1 and 500)
);
create table public.tutor_notes (
  meeting_id uuid primary key references public.meetings on delete cascade,
  words text not null default '',
  mistakes text not null default '',
  practise text not null default ''
);
create table public.student_notes (
  meeting_id uuid not null references public.meetings on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  text text not null,
  primary key (meeting_id, user_id)
);
alter table public.chat enable row level security;
alter table public.tutor_notes enable row level security;
alter table public.student_notes enable row level security;
revoke all on public.chat, public.tutor_notes, public.student_notes from anon, authenticated;
grant all on public.chat, public.tutor_notes, public.student_notes to service_role;
