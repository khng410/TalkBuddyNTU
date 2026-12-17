-- One call for what the shop page needs about a person: what they own (with the whole item), and for each shop their points and
-- whether it is closed to them. Built from the existing balance() and shop_closed(), so the rules stay in one place.
create function public.shop_state(p_user uuid) returns jsonb language sql stable as $$
  select jsonb_build_object(
    'owned', coalesce(
      (select jsonb_agg(jsonb_build_object('item_id', v.item_id, 'equipped', v.equipped, 'items', to_jsonb(i)))
         from public.inventory v join public.items i on i.id = v.item_id
        where v.user_id = p_user),
      '[]'::jsonb),
    'student', jsonb_build_object('points', public.balance(p_user, 'student'), 'closed', public.shop_closed(p_user, 'student')),
    'tutor', jsonb_build_object('points', public.balance(p_user, 'tutor'), 'closed', public.shop_closed(p_user, 'tutor'))
  )
$$;

-- like the other functions that take a person's id: only the server (service role) may call it
revoke execute on function public.shop_state from public, anon, authenticated;
