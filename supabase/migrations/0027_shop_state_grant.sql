-- 0026 revoked everyone and forgot the one caller: the server (service role) runs shop_state, like the other functions that take a person's id
grant execute on function public.shop_state to service_role;
