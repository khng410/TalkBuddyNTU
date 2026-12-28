-- The word reef on My classes: which words from the tutor's notes a student knows, and the day each comes back.
-- Only an addition, so the version already online keeps working.
-- card: a hash of the line, so the tutor's text is not copied. due: null when the word rests for good.
create table public.word_memory (
  user_id uuid not null references public.profiles on delete cascade,
  meeting_id uuid not null references public.meetings on delete cascade,
  card text not null check (length(card) = 32),
  step smallint not null check (step between 1 and 5),
  due date,
  primary key (user_id, meeting_id, card)
);
alter table public.word_memory enable row level security;
revoke all on public.word_memory from anon, authenticated;
grant all on public.word_memory to service_role;
