#!/usr/bin/env node
/**
 * Seed Supabase with the dashboard's current local JSON snapshots and static
 * normalized tables. Run after applying supabase/schema.sql:
 *
 *   VITE_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run sb:seed
 */

import { createClient } from '@supabase/supabase-js'
import { readdir, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const LANGFUSE_DIR = join(ROOT, 'src', 'data', 'snapshots', 'langfuse')
const METABASE_DIR = join(ROOT, 'src', 'data', 'snapshots', 'metabase')

const supabaseUrl = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !serviceKey) {
  console.error('ERROR: VITE_SUPABASE_URL/SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })

await refreshRun('seed-supabase', 'started', 'Seeding local dashboard snapshots into Supabase.')

try {
  const langfuseMeta = await readJson(join(LANGFUSE_DIR, '00_meta.json'))
  await seedDirectory('langfuse', LANGFUSE_DIR, langfuseMeta?.fetchedAt)
  await seedDirectory('metabase', METABASE_DIR)
  await seedMetricContracts()
  await seedExperiments()
  await seedStudentVoice()
  await seedMetricCards()
  await refreshRun('seed-supabase', 'success', 'Seed complete.')
  console.log('✓ Supabase seed complete')
} catch (error) {
  await refreshRun('seed-supabase', 'error', error.message ?? String(error))
  throw error
}

async function seedDirectory(source, dir, defaultFetchedAt) {
  const files = (await readdir(dir)).filter((file) => file.endsWith('.json')).sort()
  for (const file of files) {
    const payload = await readJson(join(dir, file))
    const fetchedAt = payload?.fetchedAt ?? defaultFetchedAt ?? null
    await upsert('dashboard_snapshots', {
      source,
      snapshot_key: file.replace(/\.json$/, ''),
      payload,
      fetched_at: fetchedAt,
    }, 'source,snapshot_key')
    console.log(`✓ ${source}/${file}`)
  }
}

async function seedMetricCards() {
  const cards = [
    ['queries', 'How much is Ask AI being used?', 'Queries (30d)', '1.55M', 1550000, null, 'up', 'green', null, 'Langfuse video_co_pilot endpoint daily count.', 'engineering'],
    ['csat', 'Are students satisfied?', 'Overall CSAT', '93.81%', 93.81, '%', 'flat', 'green', '≥ 90%', 'Thumbs-up share among rated responses.', 'quality'],
    ['judge-agreement', 'Do students and judge agree?', 'Judge ↔ user agreement', '29.4%', 29.4, '%', 'flat', 'red', '≥ 85%', 'Offline paired judge-user agreement.', 'production-eval'],
    ['judge-sme-match', 'Are SMEs and AI judge aligned?', 'Judge ↔ SME band match', '41.6%', 41.6, '%', 'flat', 'red', '≥ 85%', 'Offline paired judge-SME band match.', 'quality'],
    ['latency', 'Is latency hurting experience?', 'Latency p95', '13.15s', 13.15, 's', 'flat', 'red', '≤ 8.0s', 'Langfuse video_co_pilot span p95.', 'engineering'],
    ['cost', 'Are we scaling efficiently?', 'LLM cost / call', '₹0.52', 0.52, '₹', 'flat', 'green', '≤ ₹1.40', 'Langfuse model mix cost per generation.', 'engineering'],
  ]
  await upsertMany('metric_cards', cards.map(([id, question, label, value, numeric_value, unit, trend, status, target, hint, layer]) => ({
    id, question, label, value, numeric_value, unit, trend, status, target, hint, layer, source: 'seed', fetched_at: new Date().toISOString(),
  })), 'id')
}

async function seedMetricContracts() {
  const contracts = [
    ['csat', 'Are students satisfied?', 'CSAT', 'Thumbs-up share among rated Ask AI responses.', 'Feedback rows where rating/value = 6.', 'Feedback rows where rating/value is 6 or 0.', 'Trino feedback table; Langfuse value distribution for snapshot view.', 'Daily for dashboard, weekly for review.', 'PM + Data', 'CSAT drops below 90% overall or falls by cohort/source.', 'High CSAT does not prove correctness; compare with judge and SME truth.'],
    ['judge-sme', 'Are SMEs and AI judge aligned?', 'Judge to SME band match', 'Share of paired traces where Master Judge band equals SME band.', 'Paired judge+SME scores with same PASS/NEUTRAL/FAIL band.', 'All paired judge+SME scores.', 'Langfuse scores after SME XLSX ingestion.', 'Weekly.', 'DS + SME Ops', 'Below 85% or mismatch spike by chapter/source/model.', 'Offline samples are not production truth until eval rules and SME scores are paired live.'],
    ['latency-p95', 'Is latency hurting experience?', 'p95 latency', '95th percentile end-to-end Ask AI processing time.', 'p95 span duration for video_co_pilot.', 'All Ask AI traces in the time window.', 'Langfuse spans; APM for infra drilldown.', 'Daily.', 'Eng + DS', 'p95 above 8s target or experiment regresses p95.', 'Client render time still requires FE instrumentation.'],
    ['context-health', 'Did Ask AI receive the context needed to answer?', 'Context health', 'Image/transcript/annotation availability split by whether the query needed that context.', 'Queries with required context present.', 'Queries where context was required.', 'Conversational query metadata + Metabase no-image classifiers.', 'Daily until stable, weekly thereafter.', 'PM + Eng + DS', 'Image-missing-needed CSAT drops or start-of-class/post-class defect spikes.', 'Raw image_url null overstates defect; chunk_url and image-needed classifier are required.'],
    ['experiment-impact', 'Did this experiment work?', 'Experiment impact', 'Control vs test delta across CSAT, judge score, latency, cost, and guardrails.', 'Test variant metric value minus control variant metric value.', 'Assigned control/test traffic by sticky experiment key.', 'Admin experiment config + Metabase/Trino readout.', 'On demand via Metabase refresh, then weekly.', 'DS experiment owner + PM', 'Experiment completed without decision, guardrail breach, or rollout scaled without readout.', 'Sample size and sticky assignment must be visible before reading impact.'],
  ]
  await upsertMany('metric_contracts', contracts.map(([id, question, metric_name, definition, numerator, denominator, source_of_truth, refresh_cadence, owner, action_trigger, caveat]) => ({
    id, question, metric_name, definition, numerator, denominator, source_of_truth, refresh_cadence, owner, action_trigger, caveat,
  })), 'id')
}

async function seedExperiments() {
  const exps = [
    ['exp-gemini-gpt-mar26', 'Gemini 3 Flash vs GPT-4.1', '@naresh', '@ajay', 'Gemini reduces cost and total latency without hurting CSAT.', 'Model comparison', 'needs_decision', 'hold', 'Lecture + OTT · production rollout after Mar 26', 'user', 'GPT-4.1', 'Gemini 3 Flash', 'observed 19.1K Gemini queries vs 88.0K GPT queries', 'Slack: Gemini vs GPT post-rollout + Metabase model tab', 'Hold wider ramp until annotated-path CSAT and stream-start gap are explained.'],
    ['exp-classifier-image', 'Classifier with image context', '@anshik', '@naresh', 'Image context improves academic/contextual classification for vague student queries.', 'Classifier input experiment', 'active', 'iterate', 'Academic contextual/non-contextual classifier', 'doubt', 'Text-only classifier', 'Text + image classifier', 'offline benchmark + prompt deployment dates under impact review', 'Slack: with image gives 93%/91%; text-only 66%/24%', 'Use Metabase experiment slice to read production CSAT and no-image/context-health impact.'],
    ['exp-chat-history-depth', 'Conversation history depth 5 -> 3', '@naresh', '@hemant', 'Reducing previous-turn context lowers latency/cost without hurting CSAT.', 'Context experiment', 'active', 'hold', '20% first-day A/B, user-sticky', 'user', 'Last 5 user queries', 'Last 3 user queries', '20% planned ramp', 'Slack MoM: experiment setup for chat history context', 'Add experiment_id logging and refresh Metabase readout once enough samples collect.'],
    ['exp-parallel-flow', 'Parallel pre-LLM pipeline', '@satyam', '@sandeep', 'Parallel transcript/image/metadata fetch reduces p90/p95 latency.', 'Latency optimization', 'shipped', 'ship', 'Production · all video_co_pilot traffic', 'all', 'Sequential pre-LLM pipeline', 'Parallel transcript + image + metadata', '100%', 'Slack: p90 16.5s -> 13.9s; p95 18s -> 16.3s', 'Keep LLM call as next bottleneck owner item.'],
    ['exp-verbosity-guardrails', 'Concise answer guardrails', '@deepesh', '@dhiraj', 'Soft overexplanation guardrails reduce word count without accuracy loss.', 'Prompt experiment', 'shipped', 'ship', 'GPT-4.1 production prompt', 'prompt', 'Default verbose prompt', 'Simplified prompt + overexplanation guardrails', 'short-term safe optimization', 'DS Iterations: word count ~190 -> ~120; accuracy drop ~0.5%', 'Investigate Chemistry 2-chapter drop before GPT-5.x guardrail rollout.'],
  ]
  await upsertMany('experiments', exps.map(([id, name, owner, reviewer, hypothesis, experiment_type, status, decision, scope, assignment_key, control_variant, test_variant, rollout, source_doc_or_slack_thread, next_action]) => ({
    id, name, owner, reviewer, hypothesis, experiment_type, status, decision, scope, assignment_key, control_variant, test_variant, rollout, source_doc_or_slack_thread, next_action,
  })), 'id')
}

async function seedStudentVoice() {
  const rows = [
    ['sv-psych-safety', 'No hesitation to ask', 'positive', 'All interviewed students', 'Students ask small, repetitive, even silly doubts to AI that they would never raise with a teacher.', 'Repeat sessions, follow-up rate, first prompt submitted', '@dhiraj', 'triaged'],
    ['sv-trust-reliability', 'Trust is high, reliability is fragile', 'mixed', '22 interviews', 'Students trust correctness when the answer loads, but keep external tools as backup when responses fail.', 'Stream failures, latency, CSAT', '@hemant', 'in_progress'],
    ['sv-annotation-paradox', 'Annotation concept works, implementation must prove value', 'negative', 'Annotation users', 'Students re-write the question even after annotation because they do not see the annotation influencing the answer.', 'Annotation usage, retry-with-annotation, context health', '@naresh', 'in_progress'],
    ['sv-verbosity', 'Precision and length matter more than depth', 'mixed', 'JEE/NEET + higher classes', 'Quality breaks when the AI answers the broad topic instead of the specific doubt or gives a long answer to a short question.', 'Verbosity flag, L1 rubric tag, word count', '@deepesh', 'shipped'],
    ['sv-discovery', 'Discoverability remains a gap', 'negative', 'Low/medium usage students', 'Several students did not know Ask AI existed or confused it with Ask Guru.', 'Impression -> CTA -> panel open funnel', '@pm', 'new'],
  ]
  await upsertMany('student_voice_themes', rows.map(([id, theme, sentiment, cohort, quote, linked_metric, owner, status]) => ({
    id, theme, sentiment, cohort, quote, linked_metric, owner, status,
  })), 'id')
}

async function readJson(path) {
  return JSON.parse(await readFile(path, 'utf8'))
}

async function upsert(table, row, onConflict) {
  const { error } = await supabase.from(table).upsert(row, { onConflict })
  if (error) throw new Error(`${table}: ${error.message}`)
}

async function upsertMany(table, rows, onConflict) {
  const { error } = await supabase.from(table).upsert(rows, { onConflict })
  if (error) throw new Error(`${table}: ${error.message}`)
  console.log(`✓ ${table} (${rows.length})`)
}

async function refreshRun(source, status, message) {
  const row = {
    source,
    status,
    message,
    finished_at: status === 'started' ? null : new Date().toISOString(),
  }
  await supabase.from('refresh_runs').insert(row)
}
