-- "All mics off" and "All cameras off" belong to the class, so that a seat booked afterwards follows them.
alter table public.meetings
  add column mics_off boolean not null default false,
  add column cameras_off boolean not null default false;

create function public.seat_follows_class() returns trigger language plpgsql as $$
begin
  select not mics_off, cameras_off into new.mic_allowed, new.cam_blocked from public.meetings where id = new.meeting_id;
  return new;
end $$;

create trigger seat_follows_class before insert on public.signups
  for each row execute function public.seat_follows_class();
