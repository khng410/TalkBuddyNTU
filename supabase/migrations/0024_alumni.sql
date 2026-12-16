-- The linked personal Google account, and whether it was the one used at the last sign-in.
alter table public.profiles add column personal_email text;
alter table public.profiles add column alumni boolean not null default false;
