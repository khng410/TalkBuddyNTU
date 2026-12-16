-- The linked personal Google account, and whether it was the one used at the last sign-in.
alter table public.profiles add column personal_email text;
alter table public.profiles add column alumni boolean not null default false;

-- One NTU and one personal Google account per person. Enforced here because Supabase can be asked to link directly.
create function public.limit_google_identities() returns trigger language plpgsql as $$
begin
  if new.provider <> 'google' then return new; end if;
  -- two links at once would otherwise both see room
  perform pg_advisory_xact_lock(hashtext(new.user_id::text));
  if exists (
    select 1 from auth.identities i
    where i.user_id = new.user_id and i.provider = 'google'
      and (coalesce(lower(i.identity_data->>'email'), '') like '%@ntu.edu.vn')
        = (coalesce(lower(new.identity_data->>'email'), '') like '%@ntu.edu.vn')
  ) then
    raise exception 'A Google account of this kind is already linked';
  end if;
  return new;
end $$;

create trigger limit_google_identities before insert on auth.identities
  for each row execute function public.limit_google_identities();
