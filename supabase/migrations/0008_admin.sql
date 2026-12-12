alter table public.profiles add column admin_level text not null default 'none'
  check (admin_level in ('none', 'moderator', 'owner'));
update public.profiles set admin_level = 'owner' where is_admin;
alter table public.profiles drop column is_admin;

-- No foreign keys on purpose: an entry stays readable whatever happens to what it names.
create table public.audit (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid,          -- null: the system
  action text not null,
  subject_id uuid,
  meeting_id uuid,
  old jsonb,
  new jsonb,
  reason text,
  owner_only boolean not null default false
);
alter table public.audit enable row level security;
revoke all on public.audit from anon, authenticated;
grant select, insert on public.audit to service_role;

create function public.audit_is_append_only() returns trigger language plpgsql as $$
begin
  -- only the yearly purge may delete, and it says so inside its own transaction
  if tg_op = 'DELETE' and current_setting('app.purge', true) = 'on' then return old; end if;
  raise exception 'The audit log is append-only';
end $$;
create trigger audit_append_only before update or delete on public.audit
  for each row execute function public.audit_is_append_only();

create function public.log_event(
  p_actor uuid, p_action text, p_subject uuid default null, p_meeting uuid default null,
  p_old jsonb default null, p_new jsonb default null, p_reason text default null, p_owner_only boolean default false
) returns void language sql as $$
  insert into public.audit (actor_id, action, subject_id, meeting_id, old, new, reason, owner_only)
  values (p_actor, p_action, p_subject, p_meeting, p_old, p_new, p_reason, p_owner_only)
$$;

/** The actor's level, or an error when they are not (or no longer) an admin. */
create function public.require_admin_level(p_actor uuid, p_owner boolean default false) returns text language plpgsql as $$
declare level text;
begin
  select admin_level into level from public.profiles where id = p_actor and not suspended;
  if level is null or level = 'none' then raise exception 'Only an admin can do this'; end if;
  if p_owner and level <> 'owner' then raise exception 'Only an owner can do this'; end if;
  return level;
end $$;

create function public.require_may_act_on(p_actor uuid, p_target uuid) returns void language plpgsql as $$
begin
  if public.require_admin_level(p_actor) <> 'owner'
     and (select admin_level from public.profiles where id = p_target) = 'owner' then
    raise exception 'A moderator cannot act on an owner';
  end if;
end $$;

create function public.set_admin_level(p_actor uuid, p_target uuid, p_level text) returns void language plpgsql as $$
declare before text;
begin
  -- one change at a time, so two owners cannot demote each other into none
  perform pg_advisory_xact_lock(hashtext('admin-levels'));
  perform public.require_admin_level(p_actor, true);
  select admin_level into before from public.profiles where id = p_target;
  if before = 'owner' and p_level <> 'owner'
     and (select count(*) from public.profiles where admin_level = 'owner' and not suspended) <= 1 then
    raise exception 'The last owner cannot be removed';
  end if;
  update public.profiles set admin_level = p_level where id = p_target;
  perform public.log_event(p_actor, 'admin.level', p_target, null, to_jsonb(before), to_jsonb(p_level), null, true);
end $$;

create function public.set_tutor_status(p_actor uuid, p_target uuid, p_status text) returns void language plpgsql as $$
declare before text;
begin
  perform public.require_may_act_on(p_actor, p_target);
  if p_actor = p_target and p_status = 'approved' then raise exception 'You cannot approve your own application'; end if;
  select tutor_status into before from public.profiles where id = p_target for update;
  update public.profiles set tutor_status = p_status where id = p_target;
  if p_status <> 'approved' then
    update public.meetings set status = 'cancelled' where tutor_id = p_target and status = 'scheduled';
  end if;
  perform public.log_event(p_actor, 'tutor.status', p_target, null, to_jsonb(before), to_jsonb(p_status));
end $$;

create function public.set_suspended(p_actor uuid, p_target uuid, p_value boolean) returns void language plpgsql as $$
begin
  perform public.require_may_act_on(p_actor, p_target);
  if p_actor = p_target and p_value then raise exception 'You cannot suspend yourself'; end if;
  update public.profiles set suspended = p_value where id = p_target;
  perform public.log_event(p_actor, 'account.suspended', p_target, null, to_jsonb(not p_value), to_jsonb(p_value));
end $$;

create function public.update_settings(p_actor uuid, p_student int, p_tutor int, p_cap int) returns void language plpgsql as $$
declare before jsonb;
begin
  perform public.require_admin_level(p_actor, true);
  select to_jsonb(s) - 'id' into before from public.settings s for update;
  update public.settings set student_points = p_student, tutor_points = p_tutor, daily_cap = p_cap where id;
  perform public.log_event(p_actor, 'settings.change', null, null, before,
    jsonb_build_object('student_points', p_student, 'tutor_points', p_tutor, 'daily_cap', p_cap), null, true);
end $$;

create function public.create_item(p_actor uuid, p_shop text, p_type text, p_name text, p_price int, p_look text)
returns uuid language plpgsql as $$
declare made public.items;
begin
  perform public.require_admin_level(p_actor, true);
  insert into public.items (shop, type, name, price, look) values (p_shop, p_type, p_name, p_price, p_look) returning * into made;
  perform public.log_event(p_actor, 'item.create', made.id, null, null, to_jsonb(made), null, true);
  return made.id;
end $$;

create function public.update_item(p_actor uuid, p_item uuid, p_price int, p_active boolean) returns void language plpgsql as $$
declare before jsonb;
begin
  perform public.require_admin_level(p_actor, true);
  select jsonb_build_object('price', price, 'active', active) into before from public.items where id = p_item for update;
  update public.items set price = p_price, active = p_active where id = p_item;
  perform public.log_event(p_actor, 'item.change', p_item, null, before,
    jsonb_build_object('price', p_price, 'active', p_active), null, true);
end $$;

create function public.resolve_report(p_actor uuid, p_report uuid) returns void language plpgsql as $$
declare r public.reports;
begin
  perform public.require_admin_level(p_actor);
  update public.reports set status = 'resolved' where id = p_report returning * into r;
  perform public.log_event(p_actor, 'report.resolve', r.student_id, r.meeting_id);
end $$;

do $$
declare f text;
begin
  foreach f in array array['log_event', 'require_admin_level', 'require_may_act_on', 'set_admin_level',
    'set_tutor_status', 'set_suspended', 'update_settings', 'create_item', 'update_item', 'resolve_report']
  loop
    execute format('revoke execute on function public.%I from public, anon, authenticated', f);
    execute format('grant execute on function public.%I to service_role', f);
  end loop;
end $$;
