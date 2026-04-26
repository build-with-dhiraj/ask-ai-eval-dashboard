/**
 * Typed accessors over the Langfuse snapshot pulled by `npm run lf:fetch`.
 *
 * Each Langfuse CLI response is wrapped as { ok, status, body: { data: [...] } }.
 * The helpers below unwrap that and expose flat arrays + the snapshot meta.
 */

import meta from './00_meta.json' with { type: 'json' }
import project from './01_project.json' with { type: 'json' }
import promptsList from './02_prompts_list.json' with { type: 'json' }
import promptMasterJudge from './02b_prompt_master_judge_v7.json' with { type: 'json' }
import promptEvalPreProd from './02c_prompt_eval_pre_prod.json' with { type: 'json' }
import datasetsList from './03_datasets_list.json' with { type: 'json' }
import scoreConfigsRaw from './04_score_configs.json' with { type: 'json' }
import evaluatorsRaw from './05_evaluators.json' with { type: 'json' }
import annotationQueuesRaw from './06_annotation_queues.json' with { type: 'json' }
import evaluationRulesRaw from './07_evaluation_rules.json' with { type: 'json' }
import csatDailyRaw from './08_csat_daily.json' with { type: 'json' }
import csatValueDistRaw from './09_csat_value_dist.json' with { type: 'json' }
import obsCountByNameRaw from './10_obs_count_by_name.json' with { type: 'json' }
import latencyPercentilesRaw from './11_latency_percentiles.json' with { type: 'json' }
import tracesRecentRaw from './12_traces_recent.json' with { type: 'json' }
import volumeDailyRaw from './13_volume_daily.json' with { type: 'json' }
import latencyDailyRaw from './14_latency_daily.json' with { type: 'json' }
import costDailyRaw from './15_cost_daily.json' with { type: 'json' }
import modelMixRaw from './16_model_mix.json' with { type: 'json' }
import scoresNumericRaw from './17_scores_numeric_by_name.json' with { type: 'json' }
import scoresCategoricalRaw from './18_scores_categorical.json' with { type: 'json' }
import scores5dRaw from './19_scores_5d.json' with { type: 'json' }
import datasetRunsRaw from './20_dataset_runs.json' with { type: 'json' }
import csatByEnvRaw from './21_csat_by_environment.json' with { type: 'json' }
import tokensDailyRaw from './22_tokens_daily.json' with { type: 'json' }

// ---------- envelope unwrapping ----------
// The Langfuse CLI sometimes returns { ok, status, body: { data: [...] } }
// and sometimes { data: [...], meta: {...} } depending on the resource.
// `unwrap` handles both.

type Envelope<T> = { ok?: boolean; status?: number; body?: { data?: T[] }; data?: T[] }

function unwrap<T>(env: unknown): T[] {
  const e = env as Envelope<T>
  return e?.body?.data ?? e?.data ?? []
}

// ---------- meta ----------

export const snapshotMeta = meta as {
  fetchedAt: string
  fromTimestamp14d: string
  fromTimestamp30d: string
  fromTimestamp24h: string
  project: string
  langfuseHost: string
}

// ---------- shapes ----------

export type LfPromptListItem = {
  name: string
  tags: string[]
  lastUpdatedAt: string
  versions: number[]
  labels: string[]
  type: string
}

export type LfPrompt = {
  id: string
  createdAt: string
  updatedAt: string
  projectId: string
  createdBy: string
  prompt: unknown
  name: string
  version: number
  type: 'text' | 'chat'
  isActive: boolean
  config: Record<string, unknown>
  tags: string[]
  labels: string[]
  resolutionGraph?: unknown
  commitMessage?: string | null
}

export type LfDataset = {
  id: string
  name: string
  description: string | null
  metadata: unknown
  projectId: string
  createdAt: string
  updatedAt: string
}

export type LfEvaluator = {
  id: string
  name: string
  version: number
  scope: 'project' | 'managed'
  type: string
  prompt: string
  variables: string[]
  outputDefinition: {
    dataType: string
    reasoning?: { description: string }
    score: { description: string }
  }
  evaluationRuleCount: number
  createdAt: string
  updatedAt: string
}

export type LfMetricRow = Record<string, string | number | null>

// ---------- typed accessors ----------

export const lfProjects = unwrap<{ id: string; name: string; organization: { id: string; name: string } }>(project)
export const lfPrompts: LfPromptListItem[] = unwrap<LfPromptListItem>(promptsList)
export const lfMasterJudgePrompt = promptMasterJudge as LfPrompt
export const lfEvalPreProdPrompt = promptEvalPreProd as LfPrompt
export const lfDatasets: LfDataset[] = unwrap<LfDataset>(datasetsList)
export const lfScoreConfigs: unknown[] = unwrap(scoreConfigsRaw)
export const lfEvaluators: LfEvaluator[] = unwrap<LfEvaluator>(evaluatorsRaw)
export const lfAnnotationQueues: unknown[] = unwrap(annotationQueuesRaw)
export const lfEvaluationRules: unknown[] = unwrap(evaluationRulesRaw)

// ---------- daily series ----------

export type LfDailyCsat = { time_dimension: string; count_count: string; avg_value: number }
export const lfCsatDaily: LfDailyCsat[] = unwrap<LfDailyCsat>(csatDailyRaw)

export type LfDailyVolume = { time_dimension: string; count_count: string }
export const lfVolumeDaily: LfDailyVolume[] = unwrap<LfDailyVolume>(volumeDailyRaw)

export type LfDailyLatency = { time_dimension: string; p95_latency: number | null }
export const lfLatencyDaily: LfDailyLatency[] = unwrap<LfDailyLatency>(latencyDailyRaw)

export type LfDailyCost = { time_dimension: string; sum_totalCost: number | null; count_count: string }
export const lfCostDaily: LfDailyCost[] = unwrap<LfDailyCost>(costDailyRaw)

// ---------- aggregates ----------

export type LfCsatValueDist = { value: number; count_count: string }
export const lfCsatValueDist: LfCsatValueDist[] = unwrap<LfCsatValueDist>(csatValueDistRaw)

export type LfObsCount = { name: string; count_count: string }
export const lfObsCountByName: LfObsCount[] = unwrap<LfObsCount>(obsCountByNameRaw)

export type LfLatencyByName = {
  name: string
  p50_latency: number | null
  p90_latency: number | null
  p95_latency: number | null
  p99_latency: number | null
  count_count: string
}
export const lfLatencyByName: LfLatencyByName[] = unwrap<LfLatencyByName>(latencyPercentilesRaw)

export type LfModelMixRow = {
  providedModelName: string | null
  count_count: string
  p95_latency: number | null
  sum_totalCost: number | null
}
export const lfModelMix: LfModelMixRow[] = unwrap<LfModelMixRow>(modelMixRaw)

// ---------- judge / SME score aggregates (90d, sdk-experiment runs) ----------

export type LfScoreNumericByName = {
  name: string
  count_count: string
  avg_value: number
  min_value?: number | null
  max_value?: number | null
}
export const lfScoresNumeric: LfScoreNumericByName[] = unwrap<LfScoreNumericByName>(scoresNumericRaw)
export const lfScores5d: LfScoreNumericByName[] = unwrap<LfScoreNumericByName>(scores5dRaw)

export type LfScoreCategorical = { name: string; stringValue: string; count_count: string }
export const lfScoresCategorical: LfScoreCategorical[] = unwrap<LfScoreCategorical>(scoresCategoricalRaw)

// ---------- dataset runs ----------

export type LfDatasetRun = {
  id: string
  name: string
  description: string | null
  metadata: unknown
  datasetId: string
  datasetName: string
  datasetDescription?: string | null
  createdAt: string
  updatedAt: string
}
export const lfDatasetRuns: LfDatasetRun[] = unwrap<LfDatasetRun>(datasetRunsRaw)

// ---------- CSAT by environment / surface ----------

export type LfCsatByEnv = { environment: string; count_count: string; avg_value: number }
export const lfCsatByEnv: LfCsatByEnv[] = unwrap<LfCsatByEnv>(csatByEnvRaw)

// ---------- token usage daily ----------

export type LfTokensDaily = {
  time_dimension: string
  sum_inputTokens: string
  sum_outputTokens: string
  sum_totalTokens: string
  count_count: string
}
export const lfTokensDaily: LfTokensDaily[] = unwrap<LfTokensDaily>(tokensDailyRaw)

// ---------- recent traces ----------

export type LfRecentTrace = {
  id: string
  timestamp: string
  name: string | null
  input?: unknown
  output?: unknown
  metadata?: Record<string, unknown> | null
  userId?: string | null
  sessionId?: string | null
  release?: string | null
  version?: string | null
  tags?: string[]
  scores?: Array<{ name: string; value: number | string; dataType: string }>
}
export const lfTracesRecent: LfRecentTrace[] = unwrap<LfRecentTrace>(tracesRecentRaw)
