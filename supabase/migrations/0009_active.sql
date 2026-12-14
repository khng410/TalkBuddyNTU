alter table public.profiles add column is_active boolean not null default true;
update public.profiles set is_active = not suspended;
alter table public.profiles drop column suspended;

-- Nobody changes their own account, so an active owner always remains after an owner is deactivated.
create function public.set_active(p_actor uuid, p_target uuid, p_value boolean) returns void language plpgsql as $$
begin
  perform pg_advisory_xact_lock(hashtext('admin-levels'));
  perform public.require_may_act_on(p_actor, p_target);
  if p_actor = p_target then raise exception 'You cannot change your own account status, ask another admin to do it for yourself'; end if;
  update public.profiles set is_active = p_value where id = p_target;
  if not p_value then perform public.release_account(p_target); end if;
  perform public.log_event(p_actor, 'account.active', p_target, null, to_jsonb(not p_value), to_jsonb(p_value));
end $$;
revoke execute on function public.set_active from public, anon, authenticated;
grant execute on function public.set_active to service_role;
