create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Every minute, ask the site to close meetings that reached 60 minutes. The address and secret
-- live in Supabase Vault (see README); until they are set, this does nothing.
select cron.schedule('close-meetings', '* * * * *', $job$
  select net.http_post(
    url := url.decrypted_secret || '/api/cron/close-meetings',
    headers := jsonb_build_object('Authorization', 'Bearer ' || secret.decrypted_secret)
  )
  from vault.decrypted_secrets url, vault.decrypted_secrets secret
  where url.name = 'app_url' and secret.name = 'cron_secret'
$job$);
