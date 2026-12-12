create table public.settings (
  id boolean primary key default true check (id),
  student_points int not null default 10 check (student_points >= 0),
  tutor_points int not null default 20 check (tutor_points >= 0),
  daily_cap int not null default 2 check (daily_cap >= 0)
);
insert into public.settings default values;

-- Deleting a person with entries is refused: the history is what the university will be shown.
create table public.ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles,
  role text not null check (role in ('student', 'tutor')),
  amount int not null,
  kind text not null check (kind in ('earn', 'spend', 'correction')),
  meeting_id uuid references public.meetings,
  item_id uuid,
  created_at timestamptz not null default now()
);
create unique index ledger_one_earn on public.ledger (meeting_id, user_id, role) where kind = 'earn';
create index on public.ledger (user_id, role);

create function public.ledger_is_append_only() returns trigger language plpgsql as $$
begin
  raise exception 'The ledger is append-only; add a correction entry instead';
end $$;
create trigger ledger_append_only before update or delete on public.ledger
  for each row execute function public.ledger_is_append_only();

alter table public.settings enable row level security;
alter table public.ledger enable row level security;
revoke all on public.settings, public.ledger from anon, authenticated;
grant select, update on public.settings to service_role;
grant select, insert on public.ledger to service_role;

-- Closes the meeting and pays out, all or nothing. Calling it again does nothing.
create function public.award(p_meeting uuid, p_students uuid[], p_counts boolean, p_ended_at timestamptz) returns void language plpgsql as $$
declare
  m public.meetings;
  s public.settings;
  person record;
begin
  select * into m from public.meetings where id = p_meeting for update;
  if not found or m.status in ('ended', 'cancelled') then return; end if;
  update public.meetings set status = 'ended', counted = p_counts, ended_at = p_ended_at where id = p_meeting;
  if not p_counts then return; end if;
  select * into s from public.settings;

  for person in
    select user_id, role from (
      select unnest(p_students) as user_id, 'student' as role
      union all select m.tutor_id, 'tutor'
    ) paid order by user_id  -- same lock order everywhere, so two payouts cannot deadlock
  loop
    perform pg_advisory_xact_lock(hashtext(person.user_id::text));
    if person.role = 'tutor' and not exists (
      select 1 from public.profiles where id = person.user_id and tutor_status = 'approved'
    ) then continue; end if;
    -- a deactivated account earns nothing (the column is added by a later migration)
    if not (select is_active from public.profiles where id = person.user_id) then continue; end if;
    -- nobody can practise in two rooms at once: skip someone already paid for this same stretch of time
    if (select coalesce(sum(greatest(extract(epoch from
          least(coalesce(here.left_at, p_ended_at), coalesce(there.left_at, other.ended_at))
          - greatest(here.joined_at, there.joined_at)), 0)), 0)
        from public.attendance here
        join public.attendance there on there.user_id = here.user_id and there.meeting_id <> here.meeting_id
        join public.meetings other on other.id = there.meeting_id
        join public.ledger l on l.meeting_id = other.id and l.user_id = here.user_id and l.kind = 'earn'
        where here.meeting_id = p_meeting and here.user_id = person.user_id
          and here.joined_at is not null and there.joined_at is not null
       ) > 300  -- a few minutes of overlap is just leaving one room late
    then continue; end if;
    if (select count(*) from public.ledger l join public.meetings other on other.id = l.meeting_id
        where l.user_id = person.user_id and l.role = person.role and l.kind = 'earn'
          and (other.starts_at at time zone 'Asia/Ho_Chi_Minh')::date = (m.starts_at at time zone 'Asia/Ho_Chi_Minh')::date
       ) < s.daily_cap then
      insert into public.ledger (user_id, role, amount, kind, meeting_id)
      values (person.user_id, person.role,
              case person.role when 'tutor' then s.tutor_points else s.student_points end, 'earn', p_meeting);
    end if;
  end loop;
end $$;
revoke execute on function public.award from public, anon, authenticated;
grant execute on function public.award to service_role;
