-- What the page header needs about the signed-in person, in one call instead of four (warnings, worn items, photo, alumnus):
-- whether they have any warning (a removed one still counts, as before), what they wear (nothing from a shop closed to them),
-- the photo's time if they use one, and whether they are an alumnus. shop_closed() stays the one place that decides "closed".
create function public.header_state(p_user uuid) returns jsonb language sql stable as $$
  select jsonb_build_object(
    'warnings', exists (select 1 from public.warnings where user_id = p_user),
    'worn', coalesce(
      (select jsonb_agg(jsonb_build_object('type', i.type, 'look', i.look))
         from public.inventory v join public.items i on i.id = v.item_id
        where v.user_id = p_user and v.equipped and not public.shop_closed(p_user, i.shop)),
      '[]'::jsonb),
    'photo', (select updated_at from public.profile_photos where user_id = p_user and in_use),
    'alumni', coalesce((select alumni from public.profiles where id = p_user), false)
  )
$$;

-- only the server (service role) runs it, like the other functions that take a person's id
revoke execute on function public.header_state from public, anon, authenticated;
grant execute on function public.header_state to service_role;
