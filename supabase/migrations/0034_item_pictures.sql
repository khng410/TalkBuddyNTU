-- Pictures an owner uploads for shop items: small webp, base64, kept here like profile photos. An item's look points at one by id.
create table public.item_pictures (
  id uuid primary key default gen_random_uuid(),
  image text not null check (char_length(image) <= 400000),
  created_at timestamptz not null default now()
);
alter table public.item_pictures enable row level security;
revoke all on public.item_pictures from anon, authenticated;
grant all on public.item_pictures to service_role;
