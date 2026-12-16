-- What someone says about themselves when asking to be a tutor. profiles.tutor_status still says where they stand.
create table public.tutor_applications (
  user_id uuid primary key references public.profiles on delete cascade,
  major text not null check (char_length(major) between 1 and 120),
  year text not null check (year in ('1', '2', '3', '4', '5+', 'lecturer')),
  languages jsonb not null check (jsonb_typeof(languages) = 'array' and jsonb_array_length(languages) > 0),
  certificate text not null default '' check (char_length(certificate) <= 200),
  why text not null check (char_length(why) between 1 and 1000),
  -- base64 of a webp; deleted once the application is decided
  photo text check (char_length(photo) <= 4000000),
  submitted_at timestamptz not null default now(),
  decline_reason text check (char_length(decline_reason) <= 500)
);
alter table public.tutor_applications enable row level security;
revoke all on public.tutor_applications from anon, authenticated;
grant all on public.tutor_applications to service_role;

create function public.apply_as_tutor(p_user uuid, p_major text, p_year text, p_languages jsonb, p_certificate text, p_why text, p_photo text)
returns void language plpgsql as $$
declare before text;
begin
  -- the lock makes a double click wait, and then be refused
  select tutor_status into before from public.profiles where id = p_user for update;
  if before is distinct from 'none' and not (before = 'pending'
      and not exists (select 1 from public.tutor_applications where user_id = p_user)) then
    raise exception 'You have already applied or are already a tutor';
  end if;
  insert into public.tutor_applications (user_id, major, year, languages, certificate, why, photo)
    values (p_user, p_major, p_year, p_languages, p_certificate, p_why, p_photo)
    on conflict (user_id) do update set major = excluded.major, year = excluded.year, languages = excluded.languages,
      certificate = excluded.certificate, why = excluded.why, photo = excluded.photo, submitted_at = now(), decline_reason = null;
  update public.profiles set tutor_status = 'pending' where id = p_user;
  perform public.log_event(p_user, 'tutor.apply', p_user, null, to_jsonb(before), to_jsonb('pending'::text));
end $$;

revoke execute on function public.apply_as_tutor from public, anon, authenticated;
grant execute on function public.apply_as_tutor to service_role;
