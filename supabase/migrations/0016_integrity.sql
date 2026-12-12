alter table public.reports add column reporter_id uuid references public.profiles on delete cascade;
alter table public.reports add column accused_id uuid references public.profiles on delete cascade;
update public.reports set reporter_id = tutor_id, accused_id = student_id;
alter table public.reports alter column reporter_id set not null, alter column accused_id set not null;
alter table public.reports drop column tutor_id, drop column student_id;
alter table public.reports drop constraint reports_status_check;
alter table public.reports add constraint reports_status_check check (status in ('open', 'resolved', 'confirmed'));
create unique index reports_one_open on public.reports (reporter_id, accused_id, meeting_id) where status = 'open';

create table public.evidence (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports on delete cascade,
  path text,
  chat_id bigint references public.chat on delete cascade,
  check ((path is null) <> (chat_id is null))
);

create table public.warnings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  meeting_id uuid not null references public.meetings on delete cascade,
  report_id uuid not null references public.reports on delete cascade,
  reason text not null,
  issued_by uuid not null,
  created_at timestamptz not null default now(),
  removed_at timestamptz
);
-- one warning per person per class, however many reports there are about it
create unique index warnings_one_per_class on public.warnings (user_id, meeting_id) where removed_at is null;

create table public.appeals (
  id uuid primary key default gen_random_uuid(),
  warning_id uuid not null unique references public.warnings on delete cascade,
  text text not null,
  created_at timestamptz not null default now(),
  decided_by uuid,
  decided_at timestamptz,
  upheld boolean,
  decision_reason text
);

alter table public.profiles add column blocked_until timestamptz;

alter table public.evidence enable row level security;
alter table public.warnings enable row level security;
alter table public.appeals enable row level security;
revoke all on public.evidence, public.warnings, public.appeals from anon, authenticated;
grant all on public.evidence, public.warnings, public.appeals to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('evidence', 'evidence', false, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

/** Active and not serving a block. */
create function public.usable(p_user uuid) returns boolean language sql stable as $$
  select coalesce((select is_active and coalesce(blocked_until <= now(), true) from public.profiles where id = p_user), false)
$$;

create or replace function public.require_admin_level(p_actor uuid, p_owner boolean default false) returns text language plpgsql as $$
declare level text;
begin
  select admin_level into level from public.profiles where id = p_actor and public.usable(id);
  if level is null or level = 'none' then raise exception 'Only an admin can do this'; end if;
  if p_owner and level <> 'owner' then raise exception 'Only an owner can do this'; end if;
  return level;
end $$;

/** Drops bookings and cancels classes of an account that can no longer be used. */
create function public.release_account(p_user uuid) returns void language plpgsql as $$
begin
  delete from public.signups s using public.meetings m
    where s.meeting_id = m.id and s.user_id = p_user and m.status = 'scheduled';
  update public.signups s set status = 'removed' from public.meetings m
    where s.meeting_id = m.id and s.user_id = p_user and m.status = 'live';
  perform public.cancel_all_hosted(p_user, 'The tutor is no longer available');
end $$;

create or replace function public.set_active(p_actor uuid, p_target uuid, p_value boolean) returns void language plpgsql as $$
begin
  perform pg_advisory_xact_lock(hashtext('admin-levels'));
  perform public.require_may_act_on(p_actor, p_target);
  if p_actor = p_target then raise exception 'You cannot change your own account status, ask another admin to do it for yourself'; end if;
  update public.profiles set is_active = p_value where id = p_target;
  if not p_value then perform public.release_account(p_target); end if;
  perform public.log_event(p_actor, 'account.active', p_target, null, to_jsonb(not p_value), to_jsonb(p_value));
end $$;

create function public.active_warnings(p_user uuid) returns int language sql stable as $$
  select count(*)::int from public.warnings
  where user_id = p_user and removed_at is null and created_at > now() - interval '12 months'
$$;

/** Three flags in a month close that shop; a warning that made two active closes both for 6 months. */
create or replace function public.shop_closed(p_user uuid, p_role text) returns boolean language sql stable as $$
  select coalesce(public.banned_until(p_user, p_role) > now(), false)
    or exists (
      select 1 from public.warnings w
      where w.user_id = p_user and w.removed_at is null and w.created_at > now() - interval '6 months'
        and (select count(*) from public.warnings o
             where o.user_id = w.user_id and o.removed_at is null
               and o.created_at <= w.created_at and o.created_at > w.created_at - interval '12 months') >= 2
    )
$$;

/** True when this admin filed, is accused in, hosted or was booked into the case's class. */
create function public.case_involves(p_actor uuid, p_report uuid) returns boolean language sql stable as $$
  select exists (
    select 1 from public.reports r join public.meetings m on m.id = r.meeting_id
    where r.id = p_report and (
      p_actor in (r.reporter_id, r.accused_id, m.tutor_id)
      or exists (select 1 from public.signups s where s.meeting_id = m.id and s.user_id = p_actor))
  )
$$;

create function public.require_may_decide(p_actor uuid, p_report uuid) returns void language plpgsql as $$
begin
  perform public.require_admin_level(p_actor);
  if public.case_involves(p_actor, p_report) then raise exception 'You cannot decide a case about yourself or your class'; end if;
  perform public.require_may_act_on(p_actor, (select accused_id from public.reports where id = p_report));
end $$;

create function public.file_report(p_reporter uuid, p_id uuid, p_meeting uuid, p_accused uuid, p_reason text, p_paths text[], p_chat bigint[])
returns void language plpgsql as $$
declare
  member uuid;
  why text := left(trim(coalesce(p_reason, '')), 500);
begin
  if p_reporter = p_accused then raise exception 'You cannot report yourself'; end if;
  foreach member in array array[p_reporter, p_accused] loop
    if not exists (select 1 from public.meetings where id = p_meeting and tutor_id = member)
       and not exists (select 1 from public.signups where meeting_id = p_meeting and user_id = member and status in ('joined', 'removed')) then
      raise exception 'Both of you must be from that class';
    end if;
  end loop;
  if why = '' then raise exception 'Give a reason'; end if;
  if cardinality(p_paths) + cardinality(p_chat) = 0 then raise exception 'A report needs evidence: a file or a chat message'; end if;
  if exists (select 1 from unnest(p_chat) c left join public.chat on chat.id = c and chat.meeting_id = p_meeting where chat.id is null) then
    raise exception 'The chat messages must be from that class';
  end if;
  begin
    insert into public.reports (id, meeting_id, reporter_id, accused_id, reason) values (p_id, p_meeting, p_reporter, p_accused, why);
  exception when unique_violation then
    raise exception 'You already reported this person for this class';
  end;
  insert into public.evidence (report_id, path) select p_id, unnest(p_paths);
  insert into public.evidence (report_id, chat_id) select p_id, unnest(p_chat);
  perform public.log_event(p_reporter, 'report.file', p_accused, p_meeting, null, jsonb_build_object('report', p_id));
end $$;

/** Cancels out what the person still holds from one class. The ledger is only ever added to. */
create function public.reverse_earnings(p_user uuid, p_meeting uuid) returns void language sql as $$
  insert into public.ledger (user_id, role, amount, kind, meeting_id)
  select p_user, role, -sum(amount)::int, 'correction', p_meeting
  from public.ledger where user_id = p_user and meeting_id = p_meeting and kind in ('earn', 'correction')
  group by role having sum(amount) > 0
$$;

/** Returns the person when this decision blocked their account, so the caller can put them out of live rooms. */
create function public.confirm_cheating(p_actor uuid, p_report uuid, p_reason text) returns uuid language plpgsql as $$
declare
  r public.reports;
  made uuid;
  why text := left(trim(coalesce(p_reason, '')), 500);
begin
  select * into r from public.reports where id = p_report for update;
  if not found then raise exception 'This report does not exist'; end if;
  perform public.require_may_decide(p_actor, p_report);
  if r.status = 'confirmed' then return null; end if;
  if why = '' then raise exception 'Give a reason'; end if;
  -- the same lock as payouts, so points are not paid while we take them back
  perform pg_advisory_xact_lock(hashtext(r.accused_id::text));
  update public.reports set status = 'confirmed' where id = p_report;
  insert into public.warnings (user_id, meeting_id, report_id, reason, issued_by)
    values (r.accused_id, r.meeting_id, p_report, why, p_actor)
    on conflict (user_id, meeting_id) where removed_at is null do nothing
    returning id into made;
  if made is null then return null; end if;
  perform public.reverse_earnings(r.accused_id, r.meeting_id);
  perform public.log_event(p_actor, 'points.reverse', r.accused_id, r.meeting_id, null, jsonb_build_object('report', p_report));
  perform public.log_event(p_actor, 'case.confirm', r.accused_id, r.meeting_id, null,
    jsonb_build_object('report', p_report, 'warning', made), why);
  insert into public.emails (to_user, subject, body) values (r.accused_id, 'Integrity warning',
    format(E'You received an integrity warning.\nReason: %s\nYou can appeal within 7 days: sign in to TalkBuddyNTU and open {site}/appeal/%s', why, made));
  if public.active_warnings(r.accused_id) >= 3
     and not exists (select 1 from public.profiles where id = r.accused_id and blocked_until > now()) then
    update public.profiles set blocked_until = now() + interval '1 year' where id = r.accused_id;
    perform public.release_account(r.accused_id);
    perform public.log_event(null, 'account.block', r.accused_id, r.meeting_id, null, jsonb_build_object('report', p_report));
    return r.accused_id;
  end if;
  return null;
end $$;

create function public.appeal_warning(p_user uuid, p_warning uuid, p_text text) returns void language plpgsql as $$
declare
  w public.warnings;
  words text := left(trim(coalesce(p_text, '')), 2000);
begin
  select * into w from public.warnings where id = p_warning for update;
  if not found or w.user_id <> p_user then raise exception 'This is not your warning'; end if;
  if w.removed_at is not null then raise exception 'This warning was already removed'; end if;
  if now() > w.created_at + interval '7 days' then raise exception 'The 7 days for an appeal are over'; end if;
  if words = '' then raise exception 'Say why you are appealing'; end if;
  begin
    insert into public.appeals (warning_id, text) values (p_warning, words);
  exception when unique_violation then
    raise exception 'You already appealed this warning';
  end;
  perform public.log_event(p_user, 'appeal.file', p_user, w.meeting_id, null, jsonb_build_object('report', w.report_id, 'warning', p_warning));
end $$;

create function public.decide_appeal(p_actor uuid, p_appeal uuid, p_upheld boolean, p_reason text) returns void language plpgsql as $$
declare
  a public.appeals;
  w public.warnings;
  why text := left(trim(coalesce(p_reason, '')), 500);
begin
  select * into a from public.appeals where id = p_appeal for update;
  if not found then raise exception 'This appeal does not exist'; end if;
  select * into w from public.warnings where id = a.warning_id for update;
  perform public.require_may_decide(p_actor, w.report_id);
  if p_actor = w.issued_by then raise exception 'A different admin has to decide the appeal'; end if;
  if a.upheld is not null then return; end if;
  if why = '' then raise exception 'Give a reason'; end if;
  perform pg_advisory_xact_lock(hashtext(w.user_id::text));
  update public.appeals set upheld = p_upheld, decided_by = p_actor, decided_at = now(), decision_reason = why where id = p_appeal;
  if p_upheld then
    update public.warnings set removed_at = now() where id = w.id;
    insert into public.ledger (user_id, role, amount, kind, meeting_id)
      select w.user_id, role, -sum(amount)::int, 'correction', w.meeting_id
      from public.ledger where user_id = w.user_id and meeting_id = w.meeting_id and kind = 'correction'
      group by role having sum(amount) < 0;
    if public.active_warnings(w.user_id) < 3 then
      update public.profiles set blocked_until = null where id = w.user_id;
    end if;
  end if;
  perform public.log_event(p_actor, 'appeal.decide', w.user_id, w.meeting_id, null,
    jsonb_build_object('report', w.report_id, 'warning', w.id, 'upheld', p_upheld), why);
  insert into public.emails (to_user, subject, body) values (w.user_id, 'Your appeal',
    format(E'Your appeal was %s.\nReason: %s',
      case when p_upheld then 'accepted: the warning is removed' else 'not accepted' end, why));
end $$;

create function public.lift_block(p_actor uuid, p_user uuid, p_reason text) returns void language plpgsql as $$
declare before timestamptz;
begin
  perform public.require_admin_level(p_actor, true);
  if p_actor = p_user then raise exception 'You cannot lift your own block'; end if;
  if trim(coalesce(p_reason, '')) = '' then raise exception 'Give a reason'; end if;
  select blocked_until into before from public.profiles where id = p_user for update;
  update public.profiles set blocked_until = null where id = p_user;
  perform public.log_event(p_actor, 'account.unblock', p_user, null, to_jsonb(before), null, p_reason, true);
end $$;

create or replace function public.resolve_report(p_actor uuid, p_report uuid) returns void language plpgsql as $$
declare r public.reports;
begin
  perform public.require_may_decide(p_actor, p_report);
  update public.reports set status = 'resolved' where id = p_report and status = 'open' returning * into r;
  if found then
    perform public.log_event(p_actor, 'report.resolve', r.accused_id, r.meeting_id, null, jsonb_build_object('report', p_report));
  end if;
end $$;

do $$
declare f text;
begin
  foreach f in array array['usable', 'release_account', 'active_warnings', 'case_involves', 'require_may_decide',
    'file_report', 'reverse_earnings', 'confirm_cheating', 'appeal_warning', 'decide_appeal', 'lift_block']
  loop
    execute format('revoke execute on function public.%I from public, anon, authenticated', f);
    execute format('grant execute on function public.%I to service_role', f);
  end loop;
end $$;
