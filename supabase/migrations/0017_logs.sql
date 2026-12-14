alter table public.audit add column case_id uuid;
create index audit_case on public.audit (case_id) where case_id is not null;

-- Entries about a case carry its report id, so they can be read together.
create function public.audit_set_case() returns trigger language plpgsql as $$
begin
  new.case_id := (new.new ->> 'report')::uuid;
  return new;
end $$;
create trigger audit_case before insert on public.audit for each row execute function public.audit_set_case();

/** The only way an entry is ever deleted: once a day, those older than a year. */
create function public.purge_logs(p_now timestamptz) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('purge-logs'));
  if exists (select 1 from public.audit where action = 'logs.purge' and at > p_now - interval '1 day') then
    return false;
  end if;
  perform set_config('app.purge', 'on', true);
  delete from public.audit where at < p_now - interval '1 year';
  perform set_config('app.purge', 'off', true);
  delete from public.emails where sent_at < p_now - interval '1 year';
  insert into public.audit (action) values ('logs.purge');
  return true;
end $$;
revoke execute on function public.purge_logs from public, anon, authenticated;
grant execute on function public.purge_logs to service_role;
