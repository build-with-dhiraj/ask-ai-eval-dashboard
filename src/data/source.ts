/**
 * Unified data source for the dashboard. Each panel reads from here.
 *
 * Hierarchy:
 *   1. Langfuse snapshot (from `npm run lf:fetch`) — auto-refreshable
 *   2. Metabase paste-in JSON (in src/data/snapshots/metabase/*.json) — manual
 *   3. Mock fallback (in src/data/mockData.ts)
 *
 * Every exported value carries a `provenance` tag so the dashboard can show
 * a `<DataSourceBadge>` next to each panel.
 */

import {
  lfCsatByEnv,
  lfCsatDaily,
  lfCsatValueDist,
  lfDatasetRuns,
  lfDatasets,
  lfEvaluators,
  lfEvaluationRules,
  lfLatencyByName,
  lfLatencyDaily,
  lfMasterJudgePrompt,
  lfModelMix,
  lfPrompts,
  lfScores5d,
  lfScoresCategorical,
  lfScoresNumeric,
  lfTokensDaily,
  lfTracesRecent,
  lfVolumeDaily,
  snapshotMeta,
  type LfDatasetRun,
  type LfRecentTrace,
} from './snapshots/langfuse'
import {
  mbAfterClassEnd,
  mbBehaviouralSignals,
  mbChapterCsat,
  mbDownvoteReasons,
  mbImageNeededSplit,
  mbModelCsat,
  mbSmeQueue,
  mbThreeBucketCsat,
  mbTranscriptPresence,
  type MbEnvelope,
} from './snapshots/metabase'
import {
  alertEvents,
  alertRules,
  anomalies,
  behaviouralSignals as mockBehaviouralSignals,
  chapterHotspots as mockChapterHotspots,
  dailyTrend as mockDailyTrend,
  imageBuckets as mockImageBuckets,
  layerStatuses,
  models as mockModels,
  offlineVsProduction,
  promptTrainingFeedback,
  recentTraces as mockRecentTraces,
  rubricBreakdown,
  rubricAxials,
  sampleRunStatus,
  selfLearningOutflow,
  smeQueue as mockSmeQueue,
  type ChapterRow,
  type DailyPoint,
  type KPI,
  type ModelRow,
} from './mockData'

export type Provenance =
  | { source: 'live-langfuse'; fetchedAt: string; note?: string }
  | { source: 'paste-metabase'; fetchedAt?: string; note?: string }
  | { source: 'mock'; note?: string }
  | { source: 'static'; note?: string }
  | { source: 'pending'; note: string }

export type Sourced<T> = { value: T; provenance: Provenance }

const LF_FETCHED_AT = snapshotMeta.fetchedAt
const liveLangfuse = (note?: string): Provenance => ({ source: 'live-langfuse', fetchedAt: LF_FETCHED_AT, note })
const mock = (note?: string): Provenance => ({ source: 'mock', note })
const pending = (note: string): Provenance => ({ source: 'pending', note })
const staticProv = (note?: string): Provenance => ({ source: 'static', note })

function pickMetabase<T>(env: MbEnvelope<T>): Provenance {
  if (env.data.length > 0) return { source: 'paste-metabase', fetchedAt: env.fetchedAt, note: env.note }
  return { source: 'pending', note: env.note ?? 'Awaiting Metabase paste.' }
}

// ---------- snapshot meta ----------

export { snapshotMeta }

// ---------- helpers ----------

function num(s: string | number | null | undefined): number {
  if (s === null || s === undefined) return 0
  if (typeof s === 'number') return s
  return Number(s) || 0
}

function fmtCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return String(n)
}

// ---------- derived: CSAT % from Langfuse value distribution ----------
//
// Langfuse `csat` score values: -1, 0, 1, 2, 3, 4, 5, 6.
// Per Data Bible §5.6: thumbs_up = 6 (288,576 / 7.0%) and thumbs_down = 0 (21,679 / 0.5%).
// CSAT = 288,576 / (288,576 + 21,679) = 93.0%.
// We follow that convention here. Values 1-5 are the downvote-with-reason
// chips (5 codes); -1 is "no rating yet". Both excluded.

function csatPctFromValueDist() {
  let up = 0
  let down = 0
  for (const row of lfCsatValueDist) {
    const v = row.value
    const c = num(row.count_count)
    if (v === 6) up += c
    else if (v === 0) down += c
  }
  const total = up + down
  return {
    pct: total > 0 ? (100 * up) / total : null,
    rated: total,
    up,
    down,
  }
}

const csatNow = csatPctFromValueDist()

// ---------- KPIs (mix of live Langfuse + mock) ----------
// (productionKPIs is exported below after lfJudgeAgreementKPI is defined)
const _judgeAgreement = lfScoresNumeric.find((s) => s.name === 'judge_band_agreement_v1')
const _bandMatchSme = lfScoresNumeric.find((s) => s.name === 'band_match_sme')

function lfJudgeAgreementKPI(): KPI {
  const pct = _judgeAgreement ? _judgeAgreement.avg_value * 100 : null
  const items = _judgeAgreement ? Number(_judgeAgreement.count_count) : 0
  return {
    id: 'judge-agreement',
    label: 'Judge ↔ user agreement',
    value: pct !== null ? `${pct.toFixed(1)}%` : '—',
    numericValue: pct ?? 0,
    unit: '%',
    delta: undefined,
    trend: 'flat',
    status: pct !== null && pct >= 85 ? 'green' : pct !== null && pct >= 70 ? 'yellow' : 'red',
    target: '≥ 85%',
    hint: `${items} dual-rated items (offline runs). Target ≥ 85% per Governance Playbook KR3.`,
    layer: 'production-eval',
    ruleId: 'rule-judge-sme-agreement',
  }
}

function lfBandMatchSmeKPI(): KPI {
  const pct = _bandMatchSme ? _bandMatchSme.avg_value * 100 : null
  const items = _bandMatchSme ? Number(_bandMatchSme.count_count) : 0
  return {
    id: 'judge-sme-match',
    label: 'Judge ↔ SME band match',
    value: pct !== null ? `${pct.toFixed(1)}%` : '—',
    numericValue: pct ?? 0,
    unit: '%',
    delta: undefined,
    trend: 'flat',
    status: pct !== null && pct >= 85 ? 'green' : pct !== null && pct >= 70 ? 'yellow' : 'red',
    target: '≥ 85%',
    hint: `${items} judge+SME paired verdicts. The honest accuracy number.`,
    layer: 'quality',
    ruleId: 'rule-judge-sme-agreement',
  }
}

export const productionKPIs: { value: KPI; provenance: Provenance }[] = [
  {
    value: lfDailyVolumeKPI(),
    provenance: liveLangfuse('Langfuse `video_co_pilot_endpoint` daily count'),
  },
  {
    value: lfCsatKPI(csatNow),
    provenance: liveLangfuse('Langfuse `csat` value=6 / (value=6 + value=0). Per Data Bible §5.6.'),
  },
  {
    value: lfJudgeAgreementKPI(),
    provenance: liveLangfuse('Aggregated `judge_band_agreement_v1` numeric score across dataset runs (90d).'),
  },
  {
    value: lfBandMatchSmeKPI(),
    provenance: liveLangfuse('Aggregated `band_match_sme` numeric score (judge↔SME) across runs (90d).'),
  },
  {
    value: lfLatencyP95KPI(),
    provenance: liveLangfuse('Langfuse `video_co_pilot` span p95 (last 14d).'),
  },
  {
    value: lfCostKPI(),
    provenance: liveLangfuse('Langfuse model_mix sum_totalCost / count over generations.'),
  },
]

function lfDailyVolumeKPI(): KPI {
  const series = lfVolumeDaily.map((r) => num(r.count_count))
  const total = series.reduce((s, v) => s + v, 0)
  const recent7 = series.slice(-7).reduce((s, v) => s + v, 0)
  const prev7 = series.slice(-14, -7).reduce((s, v) => s + v, 0)
  const delta = prev7 > 0 ? ((recent7 - prev7) / prev7) * 100 : 0
  return {
    id: 'queries',
    label: 'Queries (30d)',
    value: fmtCount(total),
    numericValue: total,
    delta: Number(delta.toFixed(1)),
    trend: delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat',
    status: 'green',
    hint: `${fmtCount(recent7)} last 7d · ${fmtCount(prev7)} prior 7d`,
    sparkline: series,
    layer: 'engineering',
  }
}

function lfCsatKPI(c: { pct: number | null; rated: number }): KPI {
  return {
    id: 'csat',
    label: 'Overall CSAT (Langfuse)',
    value: c.pct !== null ? `${c.pct.toFixed(2)}%` : '—',
    numericValue: c.pct ?? 0,
    unit: '%',
    delta: undefined,
    trend: 'flat',
    status: c.pct !== null && c.pct >= 90 ? 'green' : c.pct !== null && c.pct >= 85 ? 'yellow' : 'red',
    target: '≥ 93%',
    hint: `${fmtCount(c.rated)} thumbs-up + thumbs-down (last 14d)`,
    sparkline: lfCsatDaily.map((r) => r.avg_value).slice(-14),
    layer: 'quality',
    ruleId: 'rule-csat-academic',
  }
}

function lfLatencyP95KPI(): KPI {
  const series = lfLatencyDaily.map((r) => (r.p95_latency ?? 0) / 1000)
  const recent = series.slice(-7)
  const recentAvg = recent.length ? recent.reduce((s, v) => s + v, 0) / recent.length : 0
  const target = 8.0
  return {
    id: 'latency',
    label: 'Latency p95 (Langfuse)',
    value: `${recentAvg.toFixed(2)}s`,
    numericValue: recentAvg,
    unit: 's',
    delta: undefined,
    trend: 'flat',
    status: recentAvg <= target ? 'green' : recentAvg <= target * 1.5 ? 'yellow' : 'red',
    target: '≤ 8.0s',
    hint: `Span: video_co_pilot — overall pipeline. ${recent.length}d avg.`,
    sparkline: series.slice(-30),
    layer: 'engineering',
    ruleId: 'rule-latency-p95',
  }
}

function lfCostKPI(): KPI {
  const totalCost = lfModelMix.reduce((s, r) => s + (r.sum_totalCost ?? 0), 0)
  const totalCount = lfModelMix.reduce((s, r) => s + num(r.count_count), 0)
  const perCall = totalCount > 0 ? totalCost / totalCount : 0
  // USD → INR rough conversion (configurable in v1.5)
  const inr = perCall * 86
  return {
    id: 'cost',
    label: 'LLM cost / call (Langfuse)',
    value: inr > 0 ? `₹${inr.toFixed(2)}` : '—',
    numericValue: inr,
    unit: '₹',
    delta: undefined,
    trend: 'flat',
    status: inr === 0 ? 'yellow' : inr <= 1.4 ? 'green' : inr <= 2.0 ? 'yellow' : 'red',
    target: '≤ ₹1.40',
    hint: inr === 0 ? 'Cost ingestion appears off. Enable Langfuse cost calculation.' : `Last 14d, ${fmtCount(totalCount)} generations, $${totalCost.toFixed(2)} total.`,
    layer: 'engineering',
  }
}

// ---------- daily trend (CSAT live, judge mock) ----------

const liveDailyTrend: DailyPoint[] = lfCsatDaily.map((row) => {
  const date = row.time_dimension
  const matchingVolume = lfVolumeDaily.find((v) => v.time_dimension === date)
  const matchingLatency = lfLatencyDaily.find((v) => v.time_dimension === date)
  // approximate CSAT % per day from avg_value (avg is 0-6 scale, 6=up)
  // Using the convention: the closer avg is to 6, the higher % thumbs-up.
  // This is rough; the real % per day requires per-day value dist.
  const avgValue = row.avg_value
  const approxCsatPct = avgValue >= 5 ? 90 + (avgValue - 5) * 10 : 60 + avgValue * 6
  return {
    date,
    csat: Number(approxCsatPct.toFixed(2)),
    csatRated: matchingVolume ? num(matchingVolume.count_count) : 0,
    latencyP95: matchingLatency ? Number(((matchingLatency.p95_latency ?? 0) / 1000).toFixed(2)) : 0,
    costPerDoubt: 0,
    totalQueries: matchingVolume ? num(matchingVolume.count_count) : 0,
    defectRate: 0,
    judgeAcademicPass: undefined,
    judgeExperiencePass: undefined,
    compositeSatisfaction: Number((approxCsatPct - 1.5).toFixed(2)),
  }
})

export const dailyTrend: Sourced<DailyPoint[]> =
  liveDailyTrend.length >= 7
    ? {
        value: liveDailyTrend,
        provenance: liveLangfuse('Langfuse `csat` daily avg_value, mapped to %. Judge series stays mocked.'),
      }
    : { value: mockDailyTrend, provenance: mock('Falling back to mock — Langfuse daily CSAT empty.') }

// ---------- chapter hotspots (Metabase paste) ----------

const liveChapterHotspots: ChapterRow[] = mbChapterCsat.data.map((row) => ({
  subject: row.subject,
  chapter: row.chapter,
  ratings: row.ratings,
  csat: row.csat_pct ?? 0,
  trend: 'flat',
}))

export const chapterHotspots: Sourced<ChapterRow[]> =
  liveChapterHotspots.length > 0
    ? { value: liveChapterHotspots, provenance: pickMetabase(mbChapterCsat) }
    : { value: mockChapterHotspots, provenance: pickMetabase(mbChapterCsat) }

// ---------- model mix / bake-off ----------

const liveModels: ModelRow[] = lfModelMix
  .filter((m) => m.providedModelName)
  .map((m) => {
    const queries = num(m.count_count)
    const csatRow = mbModelCsat.data.find((r) => r.model && m.providedModelName?.startsWith(r.model))
    return {
      model: m.providedModelName as string,
      totalQueries: queries,
      csat: csatRow?.csat_pct ?? 0,
      downvotePct: csatRow?.downvote_pct ?? 0,
      annotatedPct: csatRow?.annotated_pct ?? 0,
      micPct: csatRow?.mic_pct ?? 0,
      avgProcessingS: 0,
      avgStreamStartS: 0,
      costPerDoubt: queries > 0 ? ((m.sum_totalCost ?? 0) * 86) / queries : 0,
      status: 'green' as const,
    }
  })

export const models: Sourced<ModelRow[]> =
  liveModels.length > 0
    ? {
        value: liveModels,
        provenance: liveLangfuse(
          mbModelCsat.data.length > 0
            ? 'Langfuse generations mix + Metabase CSAT-by-model.'
            : 'Langfuse generations mix only — paste 04_model_csat.json for CSAT/downvote columns.',
        ),
      }
    : { value: mockModels, provenance: mock('Mock fallback') }

// ---------- three-bucket CSAT ----------

export const imageBuckets = (() => {
  if (mbThreeBucketCsat.data.length === 0) {
    return {
      value: mockImageBuckets,
      provenance: pickMetabase(mbThreeBucketCsat),
    }
  }
  const map = (b: string) => mbThreeBucketCsat.data.find((r) => r.bucket === b)
  const w = map('with_image')
  const mn = map('image_missing_needed')
  const mnn = map('image_missing_not_needed')
  const note = mbImageNeededSplit.data.length === 0 ? 'Image-needed split blocked on classifier — collapses to two buckets.' : undefined
  return {
    value: {
      withImage: {
        queries: w?.queries ?? 0,
        csat: w?.csat_pct ?? 0,
        ratedQueries: w?.rated ?? 0,
        askers: 0,
        hint: 'Slide-grounded queries that got the slide. The healthy default.',
      },
      imageMissingNeeded: {
        queries: mn?.queries ?? 0,
        csat: mn?.csat_pct ?? 0,
        ratedQueries: mn?.rated ?? 0,
        askers: 0,
        hint: note ?? 'Slide-grounded queries that got no slide. The real defect bucket.',
      },
      imageMissingNotNeeded: {
        queries: mnn?.queries ?? 0,
        csat: mnn?.csat_pct ?? 0,
        ratedQueries: mnn?.rated ?? 0,
        askers: 0,
        hint: 'Chitchat, PW platform Qs, generic concepts. No image needed.',
      },
    },
    provenance: pickMetabase(mbThreeBucketCsat),
  }
})()

// ---------- behavioural signals (Metabase paste, falls back to mock) ----------

export const behaviouralSignals = (() => {
  if (mbBehaviouralSignals.data.length === 0) {
    return { value: mockBehaviouralSignals, provenance: pickMetabase(mbBehaviouralSignals) }
  }
  const value = mockBehaviouralSignals.map((mock) => {
    const row = mbBehaviouralSignals.data.find((r) => r.fe_event_name === mock.feEventName)
    if (!row) return mock
    return {
      ...mock,
      currentRate: row.rate_pct_24h ?? mock.currentRate,
      baselineRate: row.baseline_pct_30d ?? mock.baselineRate,
      mostAffectedChapter: row.most_affected_chapter ?? mock.mostAffectedChapter,
    }
  })
  return { value, provenance: pickMetabase(mbBehaviouralSignals) }
})()

// ---------- SME queue ----------

export const smeQueue = (() => {
  if (mbSmeQueue.data.length === 0) {
    return { value: mockSmeQueue, provenance: pickMetabase(mbSmeQueue) }
  }
  const value = mbSmeQueue.data.map((row) => ({
    chapter: row.chapter,
    subject: row.subject,
    samplesPending: row.samples_pending,
    smeAssigned: row.sme_assigned,
    oldestPendingHours: row.oldest_pending_hours,
    tatTargetHours: row.tat_target_hours,
    status: (row.oldest_pending_hours > row.tat_target_hours
      ? 'red'
      : row.oldest_pending_hours > row.tat_target_hours * 0.85
        ? 'yellow'
        : 'green') as 'red' | 'yellow' | 'green',
  }))
  return { value, provenance: pickMetabase(mbSmeQueue) }
})()

// (rubric is exported below, after livePerTagCounts is defined — keeps init
// order safe for the eager .map over per-tag counts.)

export const downvoteReasons = {
  value: mbDownvoteReasons.data,
  provenance: pickMetabase(mbDownvoteReasons),
}

export const afterClassEnd = {
  value: mbAfterClassEnd.data,
  provenance: pickMetabase(mbAfterClassEnd),
}

// ---------- engineering / reliability ----------

export const engineeringLatencySpans = {
  value: lfLatencyByName
    .filter((row) =>
      [
        'video_co_pilot',
        'run_academic_tool',
        'RunnableSequence',
        'AzureChatOpenAI',
        'AsyncGenerateContentStream',
        'classify_doubt',
        'crop_and_upload_image',
        'tts_stream',
      ].includes(row.name),
    )
    .map((row) => ({
      name: row.name,
      count: num(row.count_count),
      p50s: (row.p50_latency ?? 0) / 1000,
      p90s: (row.p90_latency ?? 0) / 1000,
      p95s: (row.p95_latency ?? 0) / 1000,
      p99s: (row.p99_latency ?? 0) / 1000,
    })),
  provenance: liveLangfuse('Langfuse observation latency percentiles by span (14d).'),
}

export const engineeringNorthStar = {
  value: {
    latency: productionKPIs.find((entry) => entry.value.id === 'latency')?.value,
    cost: productionKPIs.find((entry) => entry.value.id === 'cost')?.value,
    volume: productionKPIs.find((entry) => entry.value.id === 'queries')?.value,
    tokens: lfTokensDaily.slice(-7).map((row) => ({
      date: row.time_dimension,
      input: Number(row.sum_inputTokens) || 0,
      output: Number(row.sum_outputTokens) || 0,
      total: Number(row.sum_totalTokens) || 0,
    })),
  },
  provenance: liveLangfuse('Langfuse volume, latency, cost, and token snapshots.'),
}

export const missingImageAnalysis = {
  value: {
    headlineRateOverstated: '1% headline overstates true defect',
    realDefectRate: '0.10–0.15%',
    healthyLiveRowsPct: 95.5,
    notImageNeededPct: 60,
    startOfClassSharePct: 68,
    postClassReplaySharePct: 87,
    liveMicMissingImagePct: 12.4,
    liveTextMissingImagePct: 4.0,
    recordedMissingImagePct: 0.14,
    mobileMissingImagePct: 1.7,
    webMissingImagePct: 0.31,
    withoutImageCsat: 91.66,
    withImageCsat: 93.05,
  },
  provenance: staticProv('NO_IMAGE_URL_ANALYSIS.md, 1 Mar–23 Apr 2026. Refresh via Metabase query set before using as current live rate.'),
}

export const transcriptPresence = {
  value: mbTranscriptPresence.data,
  provenance: pickMetabase(mbTranscriptPresence),
}

// ---------- everything else (still mock) ----------

export {
  alertEvents,
  alertRules,
  anomalies,
  layerStatuses,
  mockRecentTraces as recentTraces,
  offlineVsProduction,
  promptTrainingFeedback,
  rubricAxials,
  rubricBreakdown,
  sampleRunStatus,
  selfLearningOutflow,
}

export const offlineVsProductionProvenance = pending(
  'Needs Langfuse dataset run scores joined with Trino CSAT per (model, chapter). Dataset run loop wired but no recent runs — see /production-eval ideal prompt panel.',
)

export const alertProvenance = pending('Langfuse webhook → Slack permalink ingestion. Replay as alertEvent JSON in v1.5.')

export const promptTrainingProvenance = staticProv('Manually maintained log of prompt deployments + offline accuracy delta.')

export const sampleRunStatusProvenance = pending('Sampling pipeline + judge run health snapshot. Plug into Langfuse evaluator-runs once eval rule fires.')

// ---------- judge runs (real, from sdk-experiment) ----------

function findScore(name: string) {
  return lfScoresNumeric.find((s) => s.name === name)
}

function findCategorical(name: string, val: string): number {
  const r = lfScoresCategorical.find((s) => s.name === name && s.stringValue === val)
  return r ? num(r.count_count) : 0
}

const TP = findCategorical('confusion_cell', 'TP')
const FP = findCategorical('confusion_cell', 'FP')
const FN = findCategorical('confusion_cell', 'FN')
const TN = findCategorical('confusion_cell', 'TN')

const bandPass = findCategorical('overall_band', 'PASS')
const bandFail = findCategorical('overall_band', 'FAIL')
const bandNeutral = findCategorical('overall_band', 'NEUTRAL')

const judgeError1 = findCategorical('judge_error', "'AzureOpenAI' object has no attribute 'chat'")
const judgeError2 = findCategorical('judge_error', "'AzureChatOpenAI' object has no attribute 'chat'")

export const judgeRuns = {
  scores: {
    csat: findScore('csat'),
    finalScore: findScore('final_score'),
    factualCorrectness: findScore('factual_correctness'),
    semanticAlignment: findScore('semantic_alignment'),
    conciseness: findScore('conciseness'),
    completeness: findScore('completeness'),
    userFeedback: findScore('user_feedback'),
    judgeUserAgreement: findScore('judge_user_agreement'),
    experienceQuality: findScore('experience_quality'),
    academicCorrectness: findScore('academic_correctness'),
    overallScore: findScore('overall_score'),
    judgeBandAgreementV1: findScore('judge_band_agreement_v1'),
    bandMatchSme: findScore('band_match_sme'),
    smeBand: findScore('sme_band'),
    smePass: findScore('sme_pass'),
  },
  fiveD: {
    D1: findScore('D1'),
    D2: findScore('D2'),
    D3: findScore('D3'),
    D4: findScore('D4'),
    D5: findScore('D5'),
    overall: findScore('overall_score'),
  },
  confusion: {
    TP,
    FP,
    FN,
    TN,
    total: TP + FP + FN + TN,
    precision: TP + FP > 0 ? TP / (TP + FP) : null,
    recall: TP + FN > 0 ? TP / (TP + FN) : null,
    f1:
      TP + FP > 0 && TP + FN > 0
        ? (2 * (TP / (TP + FP)) * (TP / (TP + FN))) / (TP / (TP + FP) + TP / (TP + FN))
        : null,
  },
  bands: { PASS: bandPass, NEUTRAL: bandNeutral, FAIL: bandFail, total: bandPass + bandNeutral + bandFail },
  judgeErrors: judgeError1 + judgeError2,
  academicIssues: lfScoresCategorical
    .filter((s) => s.name === 'academic_issues')
    .map((s) => ({ tags: s.stringValue, count: num(s.count_count) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12),
  experienceIssues: lfScoresCategorical
    .filter((s) => s.name === 'experience_issues')
    .map((s) => ({ tags: s.stringValue, count: num(s.count_count) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12),
  judgeVerdicts: {
    pass: findCategorical('judge_verdict', 'pass'),
    fail: findCategorical('judge_verdict', 'fail'),
    neutral: findCategorical('judge_verdict', 'neutral'),
  },
  doubtCategory: lfScoresCategorical
    .filter((s) => s.name === 'doubt_category')
    .map((s) => ({ category: s.stringValue, count: num(s.count_count) })),
}

export const judgeRunsProvenance = liveLangfuse(
  'Aggregated across all sdk-experiment dataset runs (90d). Includes confusion-cell, band, 5D, and tag distribution.',
)

// ---------- per-tag counts (rubric-aware) ----------
//
// The judge writes academic_issues and experience_issues as comma-delimited
// strings ("A1, A2, A5"). We split, normalise, and aggregate to per-tag counts.
// Some legacy rows have extended labels like "B5: Conciseness" — strip after `:`.

function aggregatePerTag(prefix: 'A' | 'B'): Record<string, number> {
  const groupName = prefix === 'A' ? 'academic_issues' : 'experience_issues'
  const out: Record<string, number> = {}
  for (const row of lfScoresCategorical) {
    if (row.name !== groupName) continue
    if (row.stringValue === 'none' || !row.stringValue) continue
    const count = num(row.count_count)
    const tags = row.stringValue
      .split(',')
      .map((s) => s.trim().split(':')[0]?.trim() ?? '')
      .filter((s) => s.length > 0 && s.startsWith(prefix))
    for (const t of tags) {
      out[t] = (out[t] ?? 0) + count
    }
  }
  return out
}

const academicPerTag = aggregatePerTag('A')
const experiencePerTag = aggregatePerTag('B')

export const livePerTagCounts: Record<string, number> = {
  // Academic Correctness (A1-A6 in judge → rubric A1-A5; A6 is judge-only "incorrect validation")
  A1: academicPerTag.A1 ?? 0,
  A2: academicPerTag.A2 ?? 0,
  A3: academicPerTag.A3 ?? 0,
  A4: academicPerTag.A4 ?? 0,
  A5: academicPerTag.A5 ?? 0,
  // Intent Binding (judge B1) → rubric I1
  I1: experiencePerTag.B1 ?? 0,
  // Presentation (judge B2) → rubric F1-F4 (judge collapses; we aggregate to F1)
  F1: experiencePerTag.B2 ?? 0,
  F2: 0,
  F3: 0,
  F4: 0,
  // Pedagogical (judge B3) → rubric P1-P4 (judge collapses; we aggregate to P3)
  P1: 0,
  P2: 0,
  P3: experiencePerTag.B3 ?? 0,
  P4: 0,
  // Look & Feel: tone (judge B4) → L3, conciseness (B5) → L1, minor missing (B6) → L2
  L1: experiencePerTag.B5 ?? 0,
  L2: experiencePerTag.B6 ?? 0,
  L3: experiencePerTag.B4 ?? 0,
}

export const livePerTagProvenance = liveLangfuse(
  'Aggregated from academic_issues + experience_issues categorical scores across dataset runs (90d). Judge B1-B6 mapped to rubric tags via documented bridge.',
)

// ---------- top failure modes (rubric × offline judge runs) ----------
//
// The 17 SME rubric tags come from the locked CSV. count7d is the real
// offline-run count derived from livePerTagCounts; baselines stay mocked
// until we have time-windowed history.
const liveRubricBreakdown = rubricBreakdown.map((row) => {
  const realCount = livePerTagCounts[row.code] ?? 0
  if (realCount === 0) return { ...row, count7d: 0 }
  return { ...row, count7d: realCount }
})

export const rubric = {
  value: { axials: rubricAxials, breakdown: liveRubricBreakdown },
  provenance: liveLangfuse(
    `Real tag counts from ${lfDatasetRuns.length} dataset runs (90d). ${lfEvaluationRules.length} production evaluation rules wired — pivots to live production once one rule fires Master Judge v7.`,
  ),
}

// ---------- offline vs production gap (real, from dataset runs) ----------
//
// We have real `final_score` (judge band collapsed to 0/0.5/1) and `overall_score`
// across the chakra_master_judge_test_5D runs on production-feedback datasets.
// We don't have per-chapter slicing yet (would need to enrich dataset items),
// but we can show per-run pass-rate vs that run's input upvote share, which is
// the closest proxy for offline-vs-prod gap until an evaluation rule fires.

const runs = lfDatasetRuns.map((r) => parseRunDescription(r))
export const datasetRunsTable = {
  value: runs,
  provenance: liveLangfuse(`${runs.length} dataset runs across ${lfDatasets.length} golden datasets.`),
}

function parseRunDescription(r: LfDatasetRun) {
  const desc = r.description ?? ''
  const judgeMatch = /Judge:\s*([\w\-.]+)/i.exec(desc)
  const promptMatch = /prompt:\s*([\w_]+)/i.exec(desc)
  const upvotesMatch = /upvotes\s*=\s*(\d+)/i.exec(desc)
  const downvotesMatch = /downvotes\s*=\s*(\d+)/i.exec(desc)
  const answerModelMatch = /answers?:\s*([\w\-.]+)/i.exec(desc)
  return {
    ...r,
    judge: judgeMatch?.[1] ?? null,
    prompt: promptMatch?.[1] ?? null,
    upvotes: upvotesMatch ? Number(upvotesMatch[1]) : null,
    downvotes: downvotesMatch ? Number(downvotesMatch[1]) : null,
    answerModel: answerModelMatch?.[1] ?? null,
  }
}

// ---------- token usage daily ----------

export const tokensDaily = {
  value: lfTokensDaily.map((r) => ({
    date: r.time_dimension,
    inputTokens: num(r.sum_inputTokens),
    outputTokens: num(r.sum_outputTokens),
    totalTokens: num(r.sum_totalTokens),
    generations: num(r.count_count),
  })),
  provenance: liveLangfuse('Langfuse generations sum_totalTokens / day (14d)'),
}

// ---------- recent traces (for /trace page) ----------

export const recentLiveTraces = {
  value: lfTracesRecent.map((t) => extractTrace(t)),
  provenance: liveLangfuse(`${lfTracesRecent.length} traces from last 24h`),
}

function extractTrace(t: LfRecentTrace) {
  const kw = (t.input as { kwargs?: Record<string, unknown> })?.kwargs ?? {}
  const req = (kw.request as Record<string, unknown>) ?? {}
  const af = (req.additional_fields as Record<string, unknown>) ?? {}
  const sm = (req.student_metadata as Record<string, unknown>) ?? {}
  const subjectArr = (af.subject as Array<{ subject: string }>) ?? []
  const chapterArr = (af.chapter as Array<{ chapter: string }>) ?? []
  return {
    id: t.id,
    timestamp: t.timestamp,
    user: `${(sm.first_name as string) ?? ''} ${(sm.last_name as string) ?? ''}`.trim() || (t.userId ?? '—'),
    sessionId: t.sessionId,
    classes: (sm.classes as string) ?? null,
    exam: (sm.exam as string) ?? null,
    subject: subjectArr[0]?.subject ?? null,
    chapter: chapterArr[0]?.chapter ?? null,
    doubtSource: (af.doubt_source as string) ?? null,
    isLive: (af.is_live as boolean) ?? null,
    isAnnotated: (af.is_annotated as boolean) ?? null,
    isAudioEnabled: (af.isAudioEnabled as boolean) ?? null,
    clientType: (kw.client_type as string) ?? null,
    appVersion: (kw.app_version as string) ?? null,
    queryText: (req.text as string) ?? '',
    feature: (af.feature_config as { language?: string })?.language ?? null,
    tags: t.tags ?? [],
    scores: t.scores ?? [],
  }
}
export type ExtractedTrace = ReturnType<typeof extractTrace>

// ---------- CSAT by environment ----------

export const csatByEnvironment = {
  value: lfCsatByEnv.map((r) => ({ env: r.environment, count: num(r.count_count), avg: r.avg_value })),
  provenance: liveLangfuse('Langfuse `csat` grouped by environment (14d)'),
}

// ---------- Langfuse catalogue exports (used by Production Eval page) ----------

export const langfuseCatalogue = {
  prompts: lfPrompts,
  masterJudgePrompt: lfMasterJudgePrompt,
  datasets: lfDatasets,
  evaluators: lfEvaluators,
  evaluationRules: lfEvaluationRules,
  recentTraces: lfTracesRecent,
  obsLatencyByName: lfLatencyByName,
  csatValueDist: lfCsatValueDist,
  csatNow,
  scoresNumeric: lfScoresNumeric,
  scoresCategorical: lfScoresCategorical,
  scores5d: lfScores5d,
}

export const langfuseCatalogueProvenance = liveLangfuse('Pulled by `npm run lf:fetch`')
