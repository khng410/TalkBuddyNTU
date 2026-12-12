alter table public.signups
  add column hand_raised_at timestamptz,
  add column mic_allowed boolean not null default false,
  add column cam_blocked boolean not null default false,
  add column spoke boolean not null default false;
