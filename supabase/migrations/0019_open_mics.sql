-- Students may use their microphone unless the tutor turns it off.
alter table public.signups alter column mic_allowed set default true;
update public.signups set mic_allowed = true
  where meeting_id in (select id from public.meetings where status in ('scheduled', 'live'));
