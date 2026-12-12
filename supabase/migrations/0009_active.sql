alter table public.profiles add column is_active boolean not null default true;
update public.profiles set is_active = not suspended;
alter table public.profiles drop column suspended;
drop function public.set_suspended;

create or replace function public.require_admin_level(p_actor uuid, p_owner boolean default false) returns text language plpgsql as $$
declare level text;
begin
  select admin_level into level from public.profiles where id = p_actor and is_active;
  if level is null or level = 'none' then raise exception 'Only an admin can do this'; end if;
  if p_owner and level <> 'owner' then raise exception 'Only an owner can do this'; end if;
  return level;
end $$;

create or replace function public.set_admin_level(p_actor uuid, p_target uuid, p_level text) returns void language plpgsql as $$
declare before text;
begin
  -- one change at a time, so two owners cannot demote each other into none
  perform pg_advisory_xact_lock(hashtext('admin-levels'));
  perform public.require_admin_level(p_actor, true);
  select admin_level into before from public.profiles where id = p_target;
  -- a deactivated or blocked owner cannot act, so does not count (usable() arrives in a later migration)
  if before = 'owner' and p_level <> 'owner' and public.usable(p_target)
     and (select count(*) from public.profiles where admin_level = 'owner' and public.usable(id)) <= 1 then
    raise exception 'The last owner cannot be removed';
  end if;
  update public.profiles set admin_level = p_level where id = p_target;
  perform public.log_event(p_actor, 'admin.level', p_target, null, to_jsonb(before), to_jsonb(p_level), null, true);
end $$;

-- Nobody changes their own account, so an active owner always remains after an owner is deactivated.
create function public.set_active(p_actor uuid, p_target uuid, p_value boolean) returns void language plpgsql as $$
begin
  perform pg_advisory_xact_lock(hashtext('admin-levels'));
  perform public.require_may_act_on(p_actor, p_target);
  if p_actor = p_target then raise exception 'You cannot change your own account status, ask another admin to do it for yourself'; end if;
  update public.profiles set is_active = p_value where id = p_target;
  if not p_value then
    delete from public.signups s using public.meetings m
      where s.meeting_id = m.id and s.user_id = p_target and m.status = 'scheduled';
    update public.signups s set status = 'removed' from public.meetings m
      where s.meeting_id = m.id and s.user_id = p_target and m.status = 'live';
    update public.meetings set status = 'cancelled' where tutor_id = p_target and status = 'scheduled';
  end if;
  perform public.log_event(p_actor, 'account.active', p_target, null, to_jsonb(not p_value), to_jsonb(p_value));
end $$;
revoke execute on function public.set_active from public, anon, authenticated;
grant execute on function public.set_active to service_role;
