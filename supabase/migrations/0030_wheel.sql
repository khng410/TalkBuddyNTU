-- The lucky wheel: a spin costs points, wins a shop item by rarity odds, and earns lucky points (more when the item is already owned).
-- Everything the owner tunes lives in the settings row and on the items, so no code changes when the numbers do.
alter table public.settings
  add column wheel_on boolean not null default false,
  add column spin_cost int not null default 200 check (spin_cost >= 0),
  add column odds_normal numeric(5,2) not null default 85 check (odds_normal >= 0),
  add column odds_rare numeric(5,2) not null default 10 check (odds_rare >= 0),
  add column odds_epic numeric(5,2) not null default 3 check (odds_epic >= 0),
  add column odds_legendary numeric(5,2) not null default 1.8 check (odds_legendary >= 0),
  add column odds_mythic numeric(5,2) not null default 0.2 check (odds_mythic >= 0),
  add column dup_normal int not null default 1 check (dup_normal >= 0),
  add column dup_rare int not null default 2 check (dup_rare >= 0),
  add column dup_epic int not null default 5 check (dup_epic >= 0),
  add column dup_legendary int not null default 10 check (dup_legendary >= 0),
  add column dup_mythic int not null default 20 check (dup_mythic >= 0),
  add constraint settings_odds_total check (odds_normal + odds_rare + odds_epic + odds_legendary + odds_mythic = 100);

alter table public.items
  add column on_wheel boolean not null default true,
  add column lucky_price int check (lucky_price > 0);

create table public.lucky (
  user_id uuid not null references public.profiles on delete cascade,
  role text not null check (role in ('student', 'tutor')),
  points int not null default 0 check (points >= 0),
  primary key (user_id, role)
);
alter table public.lucky enable row level security;
revoke all on public.lucky from anon, authenticated;
grant all on public.lucky to service_role;

create function public.lucky_balance(p_user uuid, p_role text) returns int language sql stable as $$
  select coalesce((select points from public.lucky where user_id = p_user and role = p_role), 0)
$$;

-- Which rarity a roll from 0 up to (not including) 100 lands on, by the cumulative odds in the settings.
create function public.pick_rarity(p_roll double precision) returns text language sql stable as $$
  select case
    when p_roll::numeric < odds_normal then 'normal'
    when p_roll::numeric < odds_normal + odds_rare then 'rare'
    when p_roll::numeric < odds_normal + odds_rare + odds_epic then 'epic'
    when p_roll::numeric < odds_normal + odds_rare + odds_epic + odds_legendary then 'legendary'
    else 'mythic' end
  from public.settings
$$;

create function public.spin(p_user uuid, p_role text) returns jsonb language plpgsql as $$
declare
  s public.settings;
  ranks constant text[] := array['normal', 'rare', 'epic', 'legendary', 'mythic'];
  rolled text;
  given text;
  prize public.items;
  dup boolean;
  gained int;
  lucky_now int;
  i int;
begin
  -- the same lock as buy_item(), so one person's points cannot be spent twice
  perform pg_advisory_xact_lock(hashtext(p_user::text));
  select * into s from public.settings;
  if not s.wheel_on then raise exception 'The wheel is switched off'; end if;
  if p_role not in ('student', 'tutor') then raise exception 'Choose a wheel'; end if;
  if p_role = 'tutor' and not exists (select 1 from public.profiles where id = p_user and tutor_status = 'approved') then
    raise exception 'The tutor wheel is for approved tutors';
  end if;
  if public.shop_closed(p_user, p_role) then raise exception 'This shop is closed to you for now'; end if;
  if public.balance(p_user, p_role) < s.spin_cost then raise exception 'You do not have enough points'; end if;

  rolled := public.pick_rarity(random() * 100);
  -- the rolled rarity, or the next one down that has something on the wheel
  for i in reverse array_position(ranks, rolled) .. 1 loop
    select * into prize from public.items
      where shop = p_role and active and on_wheel and rarity = ranks[i] order by random() limit 1;
    if found then given := ranks[i]; exit; end if;
  end loop;
  -- raising undoes everything above, so nothing is taken
  if given is null then raise exception 'The wheel has no prize for this roll, nothing was taken'; end if;

  dup := exists (select 1 from public.inventory where user_id = p_user and item_id = prize.id);
  gained := 1;
  if dup then
    gained := gained + case given
      when 'normal' then s.dup_normal when 'rare' then s.dup_rare when 'epic' then s.dup_epic
      when 'legendary' then s.dup_legendary else s.dup_mythic end;
  else
    insert into public.inventory (user_id, item_id) values (p_user, prize.id);
  end if;
  insert into public.ledger (user_id, role, amount, kind, item_id)
    values (p_user, p_role, -s.spin_cost, 'spend', case when dup then null else prize.id end);
  insert into public.lucky (user_id, role, points) values (p_user, p_role, gained)
    on conflict (user_id, role) do update set points = public.lucky.points + gained
    returning points into lucky_now;
  perform public.log_event(p_user, 'wheel.spin', p_user, null, null,
    jsonb_build_object('item', prize.id, 'rarity', given, 'duplicate', dup, 'cost', s.spin_cost));
  return jsonb_build_object('rarity', given, 'duplicate', dup, 'item', to_jsonb(prize), 'lucky_gained', gained,
    'lucky', lucky_now, 'points', public.balance(p_user, p_role));
end $$;

revoke execute on function public.lucky_balance, public.pick_rarity, public.spin from public, anon, authenticated;
grant execute on function public.lucky_balance, public.pick_rarity, public.spin to service_role;
