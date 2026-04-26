#!/usr/bin/env node
/**
 * Pull a fresh production snapshot from Langfuse `video-co-pilot`
 * into src/data/snapshots/langfuse/. Run with:
 *
 *   source <repo>/.langfuse-env && npm run lf:fetch
 *
 * The dashboard reads these JSON files at build time. No browser-side
 * Langfuse calls (secret key would leak). Re-run whenever you want to
 * refresh the dashboard with newer numbers.
 *
 * What it pulls (all read-only, scoped to project):
 *   00_meta.json            — fetch metadata (timestamp, ranges, project)
 *   01_project.json         — project name + org
 *   02_prompts_list.json    — all prompts, version metadata
 *   02b_prompt_master_judge_v7.json — full Master Judge v7 prompt body
 *   02c_prompt_eval_pre_prod.json   — pre-prod eval prompt body
 *   03_datasets_list.json   — golden datasets
 *   04_score_configs.json   — Langfuse score config catalogue
 *   05_evaluators.json      — every evaluator definition
 *   06_annotation_queues.json — annotation queue catalogue
 *   07_evaluation_rules.json  — which evaluators are wired to fire
 *   08_csat_daily.json      — daily CSAT count + avg via metrics API
 *   09_csat_value_dist.json — raw value-bucket distribution
 *   10_obs_count_by_name.json — span volumes (last N days)
 *   11_latency_percentiles.json — p50/p90/p95/p99 by span name
 *   12_traces_recent.json   — last 25 traces (sample for trace strip)
 */

import { execFile as execFileCb } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const execFile = promisify(execFileCb)
const __dirname = dirname(fileURLToPath(import.meta.url))
const SNAPSHOT_DIR = join(__dirname, '..', 'src', 'data', 'snapshots', 'langfuse')

const NOW = new Date()
const TO_TS = NOW.toISOString()
const FROM_30D = new Date(NOW.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString()
const FROM_14D = new Date(NOW.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString()
const FROM_24H = new Date(NOW.getTime() - 24 * 60 * 60 * 1000).toISOString()
// Judge runs go back to Feb-Mar 2026
const FROM_90D = new Date(NOW.getTime() - 90 * 24 * 60 * 60 * 1000).toISOString()

if (!process.env.LANGFUSE_PUBLIC_KEY || !process.env.LANGFUSE_SECRET_KEY) {
  console.error(
    'ERROR: LANGFUSE_PUBLIC_KEY and LANGFUSE_SECRET_KEY must be set.\n' +
      'Run: source <repo>/.langfuse-env first.',
  )
  process.exit(1)
}

async function lfCli(...args) {
  const { stdout, stderr } = await execFile(
    'npx',
    ['-y', 'langfuse-cli', 'api', ...args],
    { maxBuffer: 200 * 1024 * 1024 },
  )
  if (stderr) process.stderr.write(stderr)
  return stdout.trim()
}

async function lfJson(...args) {
  const out = await lfCli(...args)
  if (!out) return { ok: false, body: null }
  try {
    return JSON.parse(out)
  } catch {
    return { raw: out }
  }
}

async function metricsQuery(query) {
  return lfJson('metrics', 'list', '--query', JSON.stringify(query))
}

async function save(filename, payload) {
  const path = join(SNAPSHOT_DIR, filename)
  await writeFile(path, JSON.stringify(payload, null, 2) + '\n', 'utf8')
  const size = JSON.stringify(payload).length
  console.log(`  ✓ ${filename}  (${(size / 1024).toFixed(1)} kB)`)
}

async function step(label, fn) {
  const t0 = Date.now()
  process.stdout.write(`→ ${label} ...`)
  try {
    await fn()
    const dt = Date.now() - t0
    console.log(`  done in ${dt}ms`)
  } catch (e) {
    console.log(`  FAILED`)
    console.error(`    ${e.message ?? e}`)
  }
}

await mkdir(SNAPSHOT_DIR, { recursive: true })
console.log(`Pulling Langfuse snapshot → ${SNAPSHOT_DIR}\n`)

// ---------- catalogue ----------

await step('project', async () => {
  const r = await lfJson('projects', 'get-public')
  await save('01_project.json', r)
})

await step('prompts list', async () => {
  const r = await lfJson('prompts', 'list', '--limit', '100')
  await save('02_prompts_list.json', r)
})

await step('master judge prompt v7 (production)', async () => {
  const r = await lfJson('prompts', 'get', 'chakra_master_judge_test_5D', '--label', 'production')
  await save('02b_prompt_master_judge_v7.json', r)
})

await step('pre-prod eval prompt', async () => {
  const r = await lfJson('prompts', 'get', 'video-co-pilot-eval-pre-prod', '--label', 'production')
  await save('02c_prompt_eval_pre_prod.json', r)
})

await step('datasets list', async () => {
  const r = await lfJson('datasets', 'list', '--limit', '100')
  await save('03_datasets_list.json', r)
})

await step('score configs', async () => {
  const r = await lfJson('score-configs', 'get-public', '--limit', '100')
  await save('04_score_configs.json', r)
})

await step('evaluators', async () => {
  const r = await lfJson('unstable-evaluators', 'list', '--limit', '100')
  await save('05_evaluators.json', r)
})

await step('annotation queues', async () => {
  const r = await lfJson('annotation-queues', 'list', '--limit', '100')
  await save('06_annotation_queues.json', r)
})

await step('evaluation rules', async () => {
  const r = await lfJson('unstable-evaluation-rules', 'list', '--limit', '100')
  await save('07_evaluation_rules.json', r)
})

// ---------- metrics: daily CSAT ----------

await step('csat daily (14d)', async () => {
  const r = await metricsQuery({
    view: 'scores-numeric',
    metrics: [
      { measure: 'count', aggregation: 'count' },
      { measure: 'value', aggregation: 'avg' },
    ],
    filters: [
      { column: 'name', operator: '=', value: 'csat', type: 'string' },
    ],
    timeDimension: { granularity: 'day' },
    fromTimestamp: FROM_14D,
    toTimestamp: TO_TS,
    orderBy: [{ field: 'time_dimension', direction: 'asc' }],
    config: { row_limit: 30 },
  })
  await save('08_csat_daily.json', r)
})

await step('csat value distribution', async () => {
  const r = await metricsQuery({
    view: 'scores-numeric',
    dimensions: [{ field: 'value' }],
    metrics: [{ measure: 'count', aggregation: 'count' }],
    filters: [{ column: 'name', operator: '=', value: 'csat', type: 'string' }],
    fromTimestamp: FROM_14D,
    toTimestamp: TO_TS,
    orderBy: [{ field: 'count_count', direction: 'desc' }],
    config: { row_limit: 20 },
  })
  await save('09_csat_value_dist.json', r)
})

// ---------- metrics: observation volume + latency ----------

await step('obs count by span name (14d)', async () => {
  const r = await metricsQuery({
    view: 'observations',
    dimensions: [{ field: 'name' }],
    metrics: [{ measure: 'count', aggregation: 'count' }],
    fromTimestamp: FROM_14D,
    toTimestamp: TO_TS,
    orderBy: [{ field: 'count_count', direction: 'desc' }],
    config: { row_limit: 50 },
  })
  await save('10_obs_count_by_name.json', r)
})

await step('latency percentiles by span (14d)', async () => {
  const r = await metricsQuery({
    view: 'observations',
    dimensions: [{ field: 'name' }],
    metrics: [
      { measure: 'latency', aggregation: 'p50' },
      { measure: 'latency', aggregation: 'p90' },
      { measure: 'latency', aggregation: 'p95' },
      { measure: 'latency', aggregation: 'p99' },
      { measure: 'count', aggregation: 'count' },
    ],
    fromTimestamp: FROM_14D,
    toTimestamp: TO_TS,
    orderBy: [{ field: 'p50_latency', direction: 'desc' }],
    config: { row_limit: 50 },
  })
  await save('11_latency_percentiles.json', r)
})

await step('volume daily (30d)', async () => {
  const r = await metricsQuery({
    view: 'observations',
    metrics: [{ measure: 'count', aggregation: 'count' }],
    filters: [{ column: 'name', operator: '=', value: 'video_co_pilot_endpoint', type: 'string' }],
    timeDimension: { granularity: 'day' },
    fromTimestamp: FROM_30D,
    toTimestamp: TO_TS,
    orderBy: [{ field: 'time_dimension', direction: 'asc' }],
    config: { row_limit: 60 },
  })
  await save('13_volume_daily.json', r)
})

await step('latency daily p95 (30d)', async () => {
  const r = await metricsQuery({
    view: 'observations',
    metrics: [{ measure: 'latency', aggregation: 'p95' }],
    filters: [{ column: 'name', operator: '=', value: 'video_co_pilot', type: 'string' }],
    timeDimension: { granularity: 'day' },
    fromTimestamp: FROM_30D,
    toTimestamp: TO_TS,
    orderBy: [{ field: 'time_dimension', direction: 'asc' }],
    config: { row_limit: 60 },
  })
  await save('14_latency_daily.json', r)
})

await step('cost daily (30d)', async () => {
  const r = await metricsQuery({
    view: 'observations',
    metrics: [{ measure: 'totalCost', aggregation: 'sum' }, { measure: 'count', aggregation: 'count' }],
    filters: [{ column: 'name', operator: '=', value: 'video_co_pilot', type: 'string' }],
    timeDimension: { granularity: 'day' },
    fromTimestamp: FROM_30D,
    toTimestamp: TO_TS,
    orderBy: [{ field: 'time_dimension', direction: 'asc' }],
    config: { row_limit: 60 },
  })
  await save('15_cost_daily.json', r)
})

await step('model mix (14d)', async () => {
  const r = await metricsQuery({
    view: 'observations',
    dimensions: [{ field: 'providedModelName' }],
    metrics: [
      { measure: 'count', aggregation: 'count' },
      { measure: 'latency', aggregation: 'p95' },
      { measure: 'totalCost', aggregation: 'sum' },
    ],
    filters: [{ column: 'type', operator: '=', value: 'GENERATION', type: 'string' }],
    fromTimestamp: FROM_14D,
    toTimestamp: TO_TS,
    orderBy: [{ field: 'count_count', direction: 'desc' }],
    config: { row_limit: 20 },
  })
  await save('16_model_mix.json', r)
})

// ---------- recent traces (sample) ----------

await step('recent traces (24h, 25)', async () => {
  const r = await lfJson(
    'traces',
    'list',
    '--limit',
    '25',
    '--from-timestamp',
    FROM_24H,
    '--order-by',
    'timestamp.desc',
  )
  await save('12_traces_recent.json', r)
})

// ---------- judge / SME score aggregates (sdk-experiment runs, 90d) ----------

await step('all numeric scores by name (90d)', async () => {
  const r = await metricsQuery({
    view: 'scores-numeric',
    dimensions: [{ field: 'name' }],
    metrics: [
      { measure: 'count', aggregation: 'count' },
      { measure: 'value', aggregation: 'avg' },
    ],
    fromTimestamp: FROM_90D,
    toTimestamp: TO_TS,
    orderBy: [{ field: 'count_count', direction: 'desc' }],
    config: { row_limit: 60 },
  })
  await save('17_scores_numeric_by_name.json', r)
})

await step('categorical scores by name+value (90d)', async () => {
  const r = await metricsQuery({
    view: 'scores-categorical',
    dimensions: [{ field: 'name' }, { field: 'stringValue' }],
    metrics: [{ measure: 'count', aggregation: 'count' }],
    fromTimestamp: FROM_90D,
    toTimestamp: TO_TS,
    orderBy: [{ field: 'count_count', direction: 'desc' }],
    config: { row_limit: 200 },
  })
  await save('18_scores_categorical.json', r)
})

await step('5D rubric scores (D1-D5)', async () => {
  const r = await metricsQuery({
    view: 'scores-numeric',
    dimensions: [{ field: 'name' }],
    metrics: [
      { measure: 'count', aggregation: 'count' },
      { measure: 'value', aggregation: 'avg' },
      { measure: 'value', aggregation: 'min' },
      { measure: 'value', aggregation: 'max' },
    ],
    filters: [
      { column: 'name', operator: 'any of', value: ['D1', 'D2', 'D3', 'D4', 'D5', 'overall_score'], type: 'stringOptions' },
    ],
    fromTimestamp: FROM_90D,
    toTimestamp: TO_TS,
    orderBy: [{ field: 'name', direction: 'asc' }],
    config: { row_limit: 20 },
  })
  await save('19_scores_5d.json', r)
})

// ---------- dataset runs (per-dataset) ----------

await step('dataset runs (all golden datasets)', async () => {
  const { readFile } = await import('node:fs/promises')
  const datasetsRaw = await readFile(join(SNAPSHOT_DIR, '03_datasets_list.json'), 'utf8')
  const parsed = JSON.parse(datasetsRaw)
  const datasets = parsed?.body?.data ?? parsed?.data ?? []
  const allRuns = []
  for (const d of datasets) {
    try {
      const runs = await lfJson('datasets', 'get-get-runs', d.name, '--limit', '20')
      const items = runs?.body?.data ?? runs?.data ?? []
      for (const it of items) allRuns.push({ ...it, datasetDescription: d.description })
    } catch (e) {
      console.error(`    skip ${d.name}: ${e?.message ?? e}`)
    }
  }
  await save('20_dataset_runs.json', { data: allRuns })
})

// ---------- environment / surface mix ----------

await step('CSAT by environment (14d)', async () => {
  const r = await metricsQuery({
    view: 'scores-numeric',
    dimensions: [{ field: 'environment' }],
    metrics: [
      { measure: 'count', aggregation: 'count' },
      { measure: 'value', aggregation: 'avg' },
    ],
    filters: [{ column: 'name', operator: '=', value: 'csat', type: 'string' }],
    fromTimestamp: FROM_14D,
    toTimestamp: TO_TS,
    orderBy: [{ field: 'count_count', direction: 'desc' }],
    config: { row_limit: 20 },
  })
  await save('21_csat_by_environment.json', r)
})

await step('token usage daily (14d)', async () => {
  const r = await metricsQuery({
    view: 'observations',
    metrics: [
      { measure: 'inputTokens', aggregation: 'sum' },
      { measure: 'outputTokens', aggregation: 'sum' },
      { measure: 'totalTokens', aggregation: 'sum' },
      { measure: 'count', aggregation: 'count' },
    ],
    filters: [{ column: 'type', operator: '=', value: 'GENERATION', type: 'string' }],
    timeDimension: { granularity: 'day' },
    fromTimestamp: FROM_14D,
    toTimestamp: TO_TS,
    orderBy: [{ field: 'time_dimension', direction: 'asc' }],
    config: { row_limit: 30 },
  })
  await save('22_tokens_daily.json', r)
})

// ---------- meta ----------

await save('00_meta.json', {
  fetchedAt: TO_TS,
  fromTimestamp14d: FROM_14D,
  fromTimestamp30d: FROM_30D,
  fromTimestamp24h: FROM_24H,
  project: 'video-co-pilot',
  langfuseHost: process.env.LANGFUSE_HOST ?? 'https://cloud.langfuse.com',
})

console.log(`\n✔ snapshot fresh as of ${TO_TS}`)
console.log(`  next: npm run dev (or refresh the dashboard browser tab).`)
