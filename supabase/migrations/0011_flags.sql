create table public.flags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  role text not null check (role in ('student', 'tutor')),
  meeting_id uuid not null references public.meetings on delete cascade,
  reason text not null check (reason in ('tutor_late', 'late_cancel', 'student_no_show')),
  created_at timestamptz not null default now(),
  removed_at timestamptz,
  removed_by uuid,
  unique (user_id, meeting_id, role)
);
alter table public.flags enable row level security;
revoke all on public.flags from anon, authenticated;
grant all on public.flags to service_role;

/** When the ban from three flags in one Vietnam month ends (it may be in the past), or null. */
create function public.banned_until(p_user uuid, p_role text) returns timestamptz language sql stable as $$
  select max(created_at + interval '30 days') from (
    select created_at, row_number() over (
      partition by date_trunc('month', created_at at time zone 'Asia/Ho_Chi_Minh') order by created_at) as nth
    from public.flags where user_id = p_user and role = p_role and removed_at is null
  ) counted where nth = 3
$$;

create function public.shop_closed(p_user uuid, p_role text) returns boolean language sql stable as $$
  select coalesce(public.banned_until(p_user, p_role) > now(), false)
$$;

create or replace function public.has_priority(p_user uuid) returns boolean language sql stable as $$
  select not public.shop_closed(p_user, 'student')
     and exists (select 1 from public.inventory v join public.items i on i.id = v.item_id
                 where v.user_id = p_user and i.type = 'priority_booking')
$$;

create or replace function public.buy_item(p_user uuid, p_item uuid) returns void language plpgsql as $$
declare i public.items;
begin
  -- the same lock as award(), so one person's points cannot be spent twice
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

create function public.add_flag(p_user uuid, p_role text, p_meeting uuid, p_reason text, p_actor uuid default null)
returns void language plpgsql as $$
begin
  insert into public.flags (user_id, role, meeting_id, reason) values (p_user, p_role, p_meeting, p_reason)
  on conflict (user_id, meeting_id, role) do nothing;
  if found then perform public.log_event(p_actor, 'flag.add', p_user, p_meeting, null, to_jsonb(p_reason)); end if;
end $$;

create function public.remove_flag(p_actor uuid, p_flag uuid) returns void language plpgsql as $$
declare f public.flags;
begin
  select * into f from public.flags where id = p_flag for update;
  perform public.require_may_act_on(p_actor, f.user_id);
  if f.user_id = p_actor then raise exception 'You cannot remove a flag from yourself'; end if;
  if f.removed_at is not null then return; end if;
  update public.flags set removed_at = now(), removed_by = p_actor where id = p_flag;
  perform public.log_event(p_actor, 'flag.remove', f.user_id, f.meeting_id, to_jsonb(f.reason));
end $$;

revoke execute on function public.banned_until, public.shop_closed, public.add_flag, public.remove_flag from public, anon, authenticated;
grant execute on function public.banned_until, public.shop_closed, public.add_flag, public.remove_flag to service_role;
