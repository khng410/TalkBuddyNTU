create table public.items (
  id uuid primary key default gen_random_uuid(),
  shop text not null check (shop in ('student', 'tutor')),
  -- study_benefit and real_good are for later phases; the app does not create them yet
  type text not null check (type in ('avatar', 'frame', 'badge', 'priority_booking', 'study_benefit', 'real_good')),
  name text not null,
  price int not null check (price >= 0),
  look text not null default '',
  active boolean not null default true
);

create table public.inventory (
  user_id uuid not null references public.profiles on delete cascade,
  item_id uuid not null references public.items,
  equipped boolean not null default false,
  primary key (user_id, item_id)
);

alter table public.ledger add foreign key (item_id) references public.items;

alter table public.items enable row level security;
alter table public.inventory enable row level security;
revoke all on public.items, public.inventory from anon, authenticated;
grant all on public.items, public.inventory to service_role;

create function public.balance(p_user uuid, p_role text) returns int language sql stable as $$
  select coalesce(sum(amount), 0)::int from public.ledger where user_id = p_user and role = p_role
$$;

create function public.buy_item(p_user uuid, p_item uuid) returns void language plpgsql as $$
declare i public.items;
begin
  -- the same lock as pay_meeting(), so one person's points cannot be spent twice
  perform pg_advisory_xact_lock(hashtext(p_user::text));
  select * into i from public.items where id = p_item;
  if not found or not i.active then raise exception 'This item is not for sale'; end if;
  if i.shop = 'tutor' and not exists (select 1 from public.profiles where id = p_user and tutor_status = 'approved') then
    raise exception 'The tutor shop is for approved tutors';
  end if;
  if public.shop_closed(p_user, i.shop) then raise exception 'This shop is closed to you for now'; end if;
  if exists (select 1 from public.inventory where user_id = p_user and item_id = p_item) then
    raise exception 'You already have this item';
  end if;
  if public.balance(p_user, i.shop) < i.price then raise exception 'You do not have enough points'; end if;
  insert into public.inventory (user_id, item_id) values (p_user, p_item);
  insert into public.ledger (user_id, role, amount, kind, item_id) values (p_user, i.shop, -i.price, 'spend', p_item);
  perform public.log_event(p_user, 'shop.buy', p_user, null, null, jsonb_build_object('item', p_item, 'price', i.price));
end $$;

revoke execute on function public.balance, public.buy_item from public, anon, authenticated;
grant execute on function public.balance, public.buy_item to service_role;
