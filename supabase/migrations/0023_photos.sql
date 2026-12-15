-- A photo someone can wear as their avatar instead of one from the shop. It is cut to a small square and kept here
-- (base64 of a webp, a few KB) so no separate file store is needed. `in_use` says whether it is the avatar right now.
create table public.profile_photos (
  user_id uuid primary key references public.profiles on delete cascade,
  image text not null check (char_length(image) <= 200000),
  in_use boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.profile_photos enable row level security;
revoke all on public.profile_photos from anon, authenticated;
grant all on public.profile_photos to service_role;
