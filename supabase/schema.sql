-- Ask AI Eval Dashboard Supabase schema
-- Apply this in a new Supabase project SQL editor before running seed scripts.

create extension if not exists pgcrypto;

create table if not exists public.dashboard_snapshots (
  id uuid primary key default gen_random_uuid(),
  source text not null check (source in ('langfuse', 'metabase', 'manual', 'static')),
  snapshot_key text not null,
  payload jsonb not null,
  fetched_at timestamptz,
  created_at timestamptz not null default now(),
  unique (source, snapshot_key)
);

create table if not exists public.metric_cards (
  id text primary key,
  question text not null,
  label text not null,
  value text not null,
  numeric_value numeric,
  unit text,
  trend text check (trend in ('up', 'down', 'flat')),
  status text check (status in ('green', 'yellow', 'red')),
  target text,
  hint text,
  layer text,
  source text not null default 'supabase',
  fetched_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.metric_contracts (
  id text primary key,
  question text not null,
  metric_name text not null,
  definition text not null,
  numerator text not null,
  denominator text not null,
  source_of_truth text not null,
  refresh_cadence text not null,
  owner text not null,
  action_trigger text not null,
  caveat text,
  updated_at timestamptz not null default now()
);

create table if not exists public.experiments (
  id text primary key,
  name text not null,
  owner text,
  reviewer text,
  hypothesis text,
  experiment_type text,
  status text not null check (status in ('active', 'needs_decision', 'guardrail_breach', 'shipped', 'rolled_back', 'inconclusive')),
  decision text check (decision in ('ship', 'scale', 'iterate', 'hold', 'rollback', 'inconclusive')),
  scope text,
  assignment_key text,
  control_variant text,
  test_variant text,
  rollout text,
  source_doc_or_slack_thread text,
  admin_config_link text,
  metabase_query_or_dashboard_link text,
  start_date date,
  end_date date,
  rollout_percent numeric,
  minimum_sample_required integer,
  next_action text,
  updated_at timestamptz not null default now()
);

create table if not exists public.experiment_readouts (
  id uuid primary key default gen_random_uuid(),
  experiment_id text not null references public.experiments(id) on delete cascade,
  sample_control integer,
  sample_test integer,
  csat_delta numeric,
  downvote_delta numeric,
  judge_delta numeric,
  latency_delta_s numeric,
  ttft_delta_s numeric,
  cost_delta_pct numeric,
  word_count_delta numeric,
  guardrail text check (guardrail in ('pass', 'watch', 'breach')),
  payload jsonb not null default '{}'::jsonb,
  fetched_at timestamptz not null default now()
);

create index if not exists experiment_readouts_experiment_id_idx
  on public.experiment_readouts (experiment_id);

create table if not exists public.experiment_configs (
  id text primary key,
  environment text not null check (environment in ('stage', 'prod')),
  name text not null,
  experiment_type text,
  product_type text,
  status text not null,
  source text not null,
  unleash_feature_name text,
  unleash_experiment_name text,
  admin_experiment_id text,
  admin_config_link text,
  unleash_link text,
  metabase_query_or_dashboard_link text,
  stickiness text,
  tags jsonb not null default '{}'::jsonb,
  ds_contract jsonb not null default '{}'::jsonb,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.experiment_variants (
  id text primary key,
  experiment_config_id text not null references public.experiment_configs(id) on delete cascade,
  environment text not null check (environment in ('stage', 'prod')),
  variant_name text not null,
  variant_role text check (variant_role in ('control', 'target', 'other')),
  payload_value text,
  traffic_percent numeric,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists experiment_variants_config_idx
  on public.experiment_variants (experiment_config_id);

create table if not exists public.experiment_sync_runs (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  environment text check (environment in ('stage', 'prod')),
  action text not null,
  status text not null check (status in ('started', 'success', 'error', 'skipped')),
  message text,
  payload jsonb not null default '{}'::jsonb,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create table if not exists public.student_voice_themes (
  id text primary key,
  theme text not null,
  sentiment text check (sentiment in ('positive', 'neutral', 'negative', 'mixed')),
  cohort text,
  quote text,
  linked_metric text,
  owner text,
  status text check (status in ('new', 'triaged', 'in_progress', 'shipped', 'closed')),
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.sme_queue_snapshots (
  id uuid primary key default gen_random_uuid(),
  chapter text not null,
  subject text,
  samples_pending integer not null default 0,
  sme_assigned text,
  oldest_pending_hours numeric,
  tat_target_hours numeric,
  status text check (status in ('green', 'yellow', 'red')),
  fetched_at timestamptz not null default now()
);

create table if not exists public.refresh_runs (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  status text not null check (status in ('started', 'success', 'error', 'skipped')),
  message text,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  payload jsonb not null default '{}'::jsonb
);

alter table public.dashboard_snapshots enable row level security;
alter table public.metric_cards enable row level security;
alter table public.metric_contracts enable row level security;
alter table public.experiments enable row level security;
alter table public.experiment_readouts enable row level security;
alter table public.experiment_configs enable row level security;
alter table public.experiment_variants enable row level security;
alter table public.experiment_sync_runs enable row level security;
alter table public.student_voice_themes enable row level security;
alter table public.sme_queue_snapshots enable row level security;
alter table public.refresh_runs enable row level security;

drop policy if exists "public read dashboard_snapshots" on public.dashboard_snapshots;
drop policy if exists "public read metric_cards" on public.metric_cards;
drop policy if exists "public read metric_contracts" on public.metric_contracts;
drop policy if exists "public read experiments" on public.experiments;
drop policy if exists "public read experiment_readouts" on public.experiment_readouts;
drop policy if exists "public read experiment_configs" on public.experiment_configs;
drop policy if exists "public read experiment_variants" on public.experiment_variants;
drop policy if exists "public read experiment_sync_runs" on public.experiment_sync_runs;
drop policy if exists "public read student_voice_themes" on public.student_voice_themes;
drop policy if exists "public read sme_queue_snapshots" on public.sme_queue_snapshots;
drop policy if exists "public read refresh_runs" on public.refresh_runs;

create policy "public read dashboard_snapshots" on public.dashboard_snapshots for select using (true);
create policy "public read metric_cards" on public.metric_cards for select using (true);
create policy "public read metric_contracts" on public.metric_contracts for select using (true);
create policy "public read experiments" on public.experiments for select using (true);
create policy "public read experiment_readouts" on public.experiment_readouts for select using (true);
create policy "public read experiment_configs" on public.experiment_configs for select using (true);
create policy "public read experiment_variants" on public.experiment_variants for select using (true);
create policy "public read experiment_sync_runs" on public.experiment_sync_runs for select using (true);
create policy "public read student_voice_themes" on public.student_voice_themes for select using (true);
create policy "public read sme_queue_snapshots" on public.sme_queue_snapshots for select using (true);
create policy "public read refresh_runs" on public.refresh_runs for select using (true);

grant usage on schema public to anon, authenticated;
grant select on public.dashboard_snapshots to anon, authenticated;
grant select on public.metric_cards to anon, authenticated;
grant select on public.metric_contracts to anon, authenticated;
grant select on public.experiments to anon, authenticated;
grant select on public.experiment_readouts to anon, authenticated;
grant select on public.experiment_configs to anon, authenticated;
grant select on public.experiment_variants to anon, authenticated;
grant select on public.experiment_sync_runs to anon, authenticated;
grant select on public.student_voice_themes to anon, authenticated;
grant select on public.sme_queue_snapshots to anon, authenticated;
grant select on public.refresh_runs to anon, authenticated;

do $$
begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'metric_cards') then
    alter publication supabase_realtime add table public.metric_cards;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'experiments') then
    alter publication supabase_realtime add table public.experiments;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'experiment_readouts') then
    alter publication supabase_realtime add table public.experiment_readouts;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'experiment_configs') then
    alter publication supabase_realtime add table public.experiment_configs;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'experiment_variants') then
    alter publication supabase_realtime add table public.experiment_variants;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'experiment_sync_runs') then
    alter publication supabase_realtime add table public.experiment_sync_runs;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'student_voice_themes') then
    alter publication supabase_realtime add table public.student_voice_themes;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'refresh_runs') then
    alter publication supabase_realtime add table public.refresh_runs;
  end if;
end
$$;
