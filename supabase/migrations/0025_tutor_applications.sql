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

-- As in 0008, and now also tidying the application and telling a new tutor.
create or replace function public.set_tutor_status(p_actor uuid, p_target uuid, p_status text) returns void language plpgsql as $$
declare before text;
begin
  perform public.require_may_act_on(p_actor, p_target);
  if p_actor = p_target and p_status = 'approved' then raise exception 'You cannot approve your own application'; end if;
  select tutor_status into before from public.profiles where id = p_target for update;
  -- an applicant is turned down only by decline_tutor, which gives them the reason
  if before = 'pending' and p_status = 'none' then raise exception 'Decline this on the Tutor applications page, with a reason'; end if;
  update public.profiles set tutor_status = p_status where id = p_target;
  if p_status <> before then
    update public.tutor_applications set photo = null, decline_reason = null where user_id = p_target;
    if p_status = 'approved' then
      insert into public.emails (to_user, subject, body) values (p_target, 'You are now a tutor',
        'Your tutor application was approved. You can now host classes: {site}/meetings/new');
    end if;
  end if;
  if p_status <> 'approved' then perform public.cancel_all_hosted(p_target, 'The tutor is no longer available'); end if;
  perform public.log_event(p_actor, 'tutor.status', p_target, null, to_jsonb(before), to_jsonb(p_status));
end $$;

create function public.require_waiting(p_target uuid) returns void language plpgsql as $$
begin
  -- the lock makes a second admin wait, and then be refused
  perform 1 from public.profiles where id = p_target and tutor_status = 'pending' for update;
  if not found then raise exception 'This application is no longer waiting'; end if;
end $$;

create function public.approve_tutor(p_actor uuid, p_target uuid) returns void language plpgsql as $$
begin
  perform public.require_may_act_on(p_actor, p_target);
  perform public.require_waiting(p_target);
  perform public.set_tutor_status(p_actor, p_target, 'approved');
end $$;

create function public.decline_tutor(p_actor uuid, p_target uuid, p_reason text) returns void language plpgsql as $$
begin
  perform public.require_may_act_on(p_actor, p_target);
  if p_actor = p_target then raise exception 'You cannot decide your own application'; end if;
  perform public.require_waiting(p_target);
  update public.profiles set tutor_status = 'none' where id = p_target;
  update public.tutor_applications set photo = null, decline_reason = p_reason where user_id = p_target;
  insert into public.emails (to_user, subject, body) values (p_target, 'Your tutor application',
    'Your application was not approved.' || E'\n\nReason: ' || p_reason
      || E'\n\nYou can fix your answers and apply again: {site}/tutor/apply');
  perform public.log_event(p_actor, 'tutor.decline', p_target, null, to_jsonb('pending'::text), to_jsonb('none'::text), p_reason);
end $$;

revoke execute on function public.require_waiting, public.approve_tutor, public.decline_tutor from public, anon, authenticated;
grant execute on function public.require_waiting, public.approve_tutor, public.decline_tutor to service_role;
