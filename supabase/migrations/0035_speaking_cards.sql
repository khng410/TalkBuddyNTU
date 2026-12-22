-- Speaking cards: the card on show, whose turn it is, and how many turns each student has had.
-- speaker_id has no foreign key: a second link from meetings to profiles would confuse the embedded queries.
alter table public.meetings
  add column card jsonb,
  add column speaker_id uuid;

alter table public.signups add column turns integer not null default 0;
