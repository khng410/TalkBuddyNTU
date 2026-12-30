-- My progress: how long a student spoke in a class, and the day a word was learned.
-- Only additions, so the version already online keeps working.

-- null: never measured. 0: measured, and no speech was heard.
alter table public.signups add column spoken_seconds int check (spoken_seconds >= 0);

-- in two steps: words from before this day keep null, "learned, day unknown"
alter table public.word_memory add column learned_at timestamptz;
alter table public.word_memory alter column learned_at set default now();

/**
 * Adds seconds of speech counted by the student's own browser. Shown to the student, and as a hint to the tutor; it decides nothing.
 * True when it was stored. Never more than the time since the start.
 */
create function public.add_speech(p_user uuid, p_meeting uuid, p_seconds int) returns boolean language plpgsql as $$
begin
  update public.signups s
    set spoken_seconds = least(
      coalesce(s.spoken_seconds, 0) + greatest(0, least(60, p_seconds)),
      greatest(0, extract(epoch from now() - m.starts_at))::int)
    from public.meetings m
    where m.id = s.meeting_id and s.meeting_id = p_meeting and s.user_id = p_user and s.status = 'joined'
      and m.starts_at <= now()
      and (m.status in ('scheduled', 'live') or (m.status = 'ended' and m.ended_at > now() - interval '2 minutes'));
  return found;
end $$;

revoke execute on function public.add_speech from public, anon, authenticated;
grant execute on function public.add_speech to service_role;
