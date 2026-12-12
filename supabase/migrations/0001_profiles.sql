create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  full_name text not null default '',
  tutor_status text not null default 'none' check (tutor_status in ('none', 'pending', 'approved')),
  is_admin boolean not null default false,
  suspended boolean not null default false
);
-- No policies on purpose: the browser key can do nothing; the server uses the service role.
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant all on public.profiles to service_role;

create function public.require_ntu_email() returns trigger language plpgsql as $$
begin
  if coalesce(lower(new.email), '') !~ '^[^@]+@ntu\.edu\.vn$' then
    raise exception 'Use your @ntu.edu.vn email address';
  end if;
  return new;
end $$;

create trigger require_ntu_email before insert or update of email on auth.users
  for each row execute function public.require_ntu_email();

create function public.sync_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email) values (new.id, lower(new.email))
  on conflict (id) do update set email = excluded.email;
  return new;
end $$;

create trigger sync_profile after insert or update of email on auth.users
  for each row execute function public.sync_profile();
