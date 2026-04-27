-- Ask AI Eval Dashboard: Langfuse observability refresh every 30 minutes
--
-- Run this in the Supabase SQL editor after deploying the dashboard API and
-- configuring its server-side env vars:
--   LANGFUSE_HOST
--   LANGFUSE_PUBLIC_KEY
--   LANGFUSE_SECRET_KEY
--   REFRESH_SECRET
--   SUPABASE_URL or VITE_SUPABASE_URL
--   SUPABASE_SERVICE_ROLE_KEY
--
-- Store secrets in Supabase Vault first. Replace the values below before
-- running, or create the same secret names through the Dashboard.
--
-- select vault.create_secret(
--   'https://ask-ai-eval-dashboard.vercel.app/api/refresh/langfuse',
--   'ask_ai_dashboard_langfuse_refresh_url'
-- );
-- select vault.create_secret(
--   '<REFRESH_SECRET>',
--   'ask_ai_dashboard_refresh_secret'
-- );

create extension if not exists pg_cron;
create extension if not exists pg_net;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'ask-ai-langfuse-refresh-30m') then
    perform cron.unschedule('ask-ai-langfuse-refresh-30m');
  end if;
end $$;

select cron.schedule(
  'ask-ai-langfuse-refresh-30m',
  '*/30 * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'ask_ai_dashboard_langfuse_refresh_url'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-refresh-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'ask_ai_dashboard_refresh_secret')
    ),
    body := jsonb_build_object('source', 'supabase-cron', 'mode', 'observability'),
    timeout_milliseconds := 25000
  ) as request_id;
  $$
);

-- Verification:
-- 1. Confirm the job exists:
--    select jobid, schedule, command from cron.job where jobname = 'ask-ai-langfuse-refresh-30m';
--
-- 2. Trigger the same HTTP call once manually:
--    select net.http_post(
--      url := (select decrypted_secret from vault.decrypted_secrets where name = 'ask_ai_dashboard_langfuse_refresh_url'),
--      headers := jsonb_build_object(
--        'Content-Type', 'application/json',
--        'x-refresh-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'ask_ai_dashboard_refresh_secret')
--      ),
--      body := jsonb_build_object('source', 'manual-sql-test', 'mode', 'observability'),
--      timeout_milliseconds := 25000
--    ) as request_id;
--
-- 3. Inspect pg_net responses for failures:
--    select * from net._http_response
--    where status_code >= 400 or error_msg is not null
--    order by created desc;
--
-- 4. Confirm fresh dashboard data:
--    select source, snapshot_key, fetched_at
--    from public.dashboard_snapshots
--    where source = 'langfuse'
--    order by snapshot_key;
--
-- 5. Confirm refresh audit trail:
--    select source, status, message, payload, finished_at
--    from public.refresh_runs
--    where source = 'langfuse'
--    order by started_at desc
--    limit 10;
