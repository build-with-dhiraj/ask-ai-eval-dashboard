import { useEffect, useState } from 'react'
import { requireSupabase, supabase } from '@/lib/supabase'
import type { ExperimentImpact, ExtractedTrace, MetricContract, Provenance, ResearchTheme, Sourced } from './source'
import {
  dailyTrend,
  engineeringLatencySpans,
  engineeringNorthStar,
  experiments,
  metricContracts,
  productionKPIs,
  recentLiveTraces,
  snapshotMeta,
  studentVoiceThemes,
} from './source'
import type { DailyPoint, KPI } from './mockData'
import type { DsContract, ExperimentTags } from './experimentHub'

type MetricCardRow = {
  id: string
  question: string
  label: string
  value: string
  numeric_value: number | null
  unit: string | null
  trend: 'up' | 'down' | 'flat' | null
  status: 'green' | 'yellow' | 'red' | null
  target: string | null
  hint: string | null
  layer: KPI['layer'] | null
  source: string
  fetched_at: string | null
}

type ExperimentRow = {
  id: string
  name: string
  owner: string | null
  reviewer: string | null
  hypothesis: string | null
  experiment_type: string | null
  status: ExperimentImpact['status']
  decision: ExperimentImpact['decision'] | null
  scope: string | null
  control_variant: string | null
  test_variant: string | null
  rollout: string | null
  source_doc_or_slack_thread: string | null
  next_action: string | null
  experiment_readouts?: Array<{
    sample_control: number | null
    sample_test: number | null
    csat_delta: number | null
    latency_delta_s: number | null
    cost_delta_pct: number | null
    judge_delta: number | null
    guardrail: ExperimentImpact['guardrail'] | null
  }>
}

type StudentVoiceRow = {
  id: string
  theme: string
  sentiment: ResearchTheme['sentiment']
  cohort: string | null
  quote: string | null
  linked_metric: string | null
  owner: string | null
  status: ResearchTheme['status']
}

export type ExperimentConfigRow = {
  id: string
  environment: 'stage' | 'prod'
  name: string
  experiment_type: string | null
  product_type: string | null
  status: string
  source: string
  unleash_feature_name: string | null
  unleash_experiment_name: string | null
  admin_experiment_id: string | null
  admin_config_link: string | null
  unleash_link: string | null
  metabase_query_or_dashboard_link: string | null
  stickiness: string | null
  tags: ExperimentTags | null
  ds_contract: DsContract | null
  payload: Record<string, unknown> | null
  updated_at: string | null
  experiment_variants?: Array<{
    id: string
    variant_name: string
    variant_role: 'control' | 'target' | 'other' | null
    payload_value: string | null
    traffic_percent: number | null
    environment: 'stage' | 'prod'
  }>
}

type DashboardSnapshotRow = {
  snapshot_key: string
  payload: unknown
  fetched_at: string | null
}

type LangfuseSnapshotState = {
  snapshots: Record<string, unknown>
  fetchedAt: string
}

type LfMetricRow = Record<string, string | number | null>

const sbProv = (note?: string, fetchedAt?: string | null): Provenance => ({
  source: 'supabase',
  fetchedAt: fetchedAt ?? undefined,
  note,
})

export function useSupabaseKpis() {
  return useSupabaseArray(productionKPIs, async () => {
    const client = requireSupabase()
    const { data, error } = await client.from('metric_cards').select('*').order('id')
    if (error) throw error
    const rows = (data ?? []) as MetricCardRow[]
    if (rows.length === 0) return productionKPIs
    return rows.map((row) => ({
      value: {
        id: row.id,
        label: row.label,
        value: row.value,
        numericValue: row.numeric_value ?? 0,
        unit: row.unit ?? undefined,
        trend: row.trend ?? undefined,
        status: row.status ?? undefined,
        target: row.target ?? undefined,
        hint: row.hint ?? undefined,
        layer: row.layer ?? undefined,
      },
      provenance: sbProv('Supabase metric_cards table', row.fetched_at),
    }))
  }, ['metric_cards'])
}

export function useSupabaseMetricContracts() {
  return useSupabaseSourced(metricContracts, async () => {
    const client = requireSupabase()
    const { data, error } = await client.from('metric_contracts').select('*').order('id')
    if (error) throw error
    const rows = (data ?? []) as Array<Record<string, unknown>>
    if (rows.length === 0) return metricContracts
    return {
      value: rows.map((row) => ({
        id: String(row.id),
        question: String(row.question),
        metricName: String(row.metric_name),
        definition: String(row.definition),
        numerator: String(row.numerator),
        denominator: String(row.denominator),
        sourceOfTruth: String(row.source_of_truth),
        refreshCadence: String(row.refresh_cadence),
        owner: String(row.owner),
        actionTrigger: String(row.action_trigger),
        caveat: String(row.caveat ?? ''),
      })) as MetricContract[],
      provenance: sbProv('Supabase metric_contracts table'),
    }
  }, ['metric_contracts'])
}

export function useSupabaseExperiments() {
  return useSupabaseSourced(experiments, async () => {
    const client = requireSupabase()
    const { data, error } = await client
      .from('experiments')
      .select('*, experiment_readouts(*)')
      .order('updated_at', { ascending: false })
    if (error) throw error
    const rows = (data ?? []) as ExperimentRow[]
    if (rows.length === 0) return experiments
    return {
      value: rows.map((row) => {
        const readout = row.experiment_readouts?.[0]
        return {
          id: row.id,
          name: row.name,
          owner: row.owner ?? '—',
          reviewer: row.reviewer ?? '—',
          hypothesis: row.hypothesis ?? 'No hypothesis provided.',
          type: row.experiment_type ?? 'Experiment',
          status: row.status,
          decision: row.decision ?? 'hold',
          scope: row.scope ?? 'All traffic',
          control: row.control_variant ?? 'Control',
          test: row.test_variant ?? 'Test',
          rollout: row.rollout ?? '—',
          sampleControl: readout?.sample_control ?? 0,
          sampleTest: readout?.sample_test ?? 0,
          csatDelta: readout?.csat_delta ?? 0,
          latencyDeltaS: readout?.latency_delta_s ?? 0,
          costDeltaPct: readout?.cost_delta_pct ?? 0,
          judgeDelta: readout?.judge_delta ?? null,
          guardrail: readout?.guardrail ?? 'watch',
          source: row.source_doc_or_slack_thread ?? 'Supabase experiment config',
          nextAction: row.next_action ?? 'Review in weekly quality review.',
        }
      }),
      provenance: sbProv('Supabase experiments + experiment_readouts tables'),
    }
  }, ['experiments', 'experiment_readouts'])
}

export function useSupabaseStudentVoice() {
  return useSupabaseSourced(studentVoiceThemes, async () => {
    const client = requireSupabase()
    const { data, error } = await client.from('student_voice_themes').select('*').order('updated_at', { ascending: false })
    if (error) throw error
    const rows = (data ?? []) as StudentVoiceRow[]
    if (rows.length === 0) return studentVoiceThemes
    return {
      value: rows.map((row) => ({
        id: row.id,
        theme: row.theme,
        sentiment: row.sentiment,
        cohort: row.cohort ?? 'Unknown cohort',
        quote: row.quote ?? '',
        linkedMetric: row.linked_metric ?? 'No linked metric',
        owner: row.owner ?? '@pm',
        status: row.status,
      })),
      provenance: sbProv('Supabase student_voice_themes table'),
    }
  }, ['student_voice_themes'])
}

export function useSupabaseExperimentConfigs() {
  return useSupabaseArray([] as ExperimentConfigRow[], async () => {
    const client = requireSupabase()
    const { data, error } = await client
      .from('experiment_configs')
      .select('*, experiment_variants(*)')
      .order('updated_at', { ascending: false })
    if (error) throw error
    return (data ?? []) as ExperimentConfigRow[]
  }, ['experiment_configs', 'experiment_variants'])
}

export function useSupabaseLangfuseSnapshots() {
  return useSupabaseSourced<LangfuseSnapshotState>({
    value: { snapshots: {}, fetchedAt: snapshotMeta.fetchedAt },
    provenance: { source: 'live-langfuse', fetchedAt: snapshotMeta.fetchedAt, note: 'Bundled Langfuse JSON fallback.' },
  }, async () => {
    const client = requireSupabase()
    const { data, error } = await client
      .from('dashboard_snapshots')
      .select('snapshot_key,payload,fetched_at')
      .eq('source', 'langfuse')
    if (error) throw error
    const rows = (data ?? []) as DashboardSnapshotRow[]
    const snapshots = Object.fromEntries(rows.map((row) => [row.snapshot_key, row.payload]))
    const meta = snapshots['00_meta'] as { fetchedAt?: string } | undefined
    const fetchedAt = meta?.fetchedAt ?? rows.find((row) => row.snapshot_key === '00_meta')?.fetched_at ?? snapshotMeta.fetchedAt
    return {
      value: { snapshots, fetchedAt },
      provenance: sbProv('Supabase dashboard_snapshots(langfuse), refreshed by cron.', fetchedAt),
    }
  }, ['dashboard_snapshots'])
}

export function useSupabaseSnapshotMeta() {
  const state = useSupabaseLangfuseSnapshots()
  const meta = state.value.snapshots['00_meta'] as typeof snapshotMeta | undefined
  return {
    value: meta ?? snapshotMeta,
    provenance: state.provenance,
  }
}

export function useSupabaseRecentLiveTraces(): Sourced<ExtractedTrace[]> {
  const state = useSupabaseLangfuseSnapshots()
  const rows = unwrapSnapshot<LfRecentTrace>(state.value.snapshots['12_traces_recent'])
  if (rows.length === 0) return recentLiveTraces
  return {
    value: rows.map((trace) => extractTrace(trace)),
    provenance: sbProv(`${rows.length} production traces from Supabase Langfuse snapshot.`, state.value.fetchedAt),
  }
}

export function useSupabaseDailyTrend(): Sourced<DailyPoint[]> {
  const state = useSupabaseLangfuseSnapshots()
  const csatDaily = unwrapSnapshot<LfMetricRow>(state.value.snapshots['08_csat_daily'])
  if (csatDaily.length < 7) return dailyTrend
  const volumeDaily = unwrapSnapshot<LfMetricRow>(state.value.snapshots['13_volume_daily'])
  const latencyDaily = unwrapSnapshot<LfMetricRow>(state.value.snapshots['14_latency_daily'])
  const points = csatDaily.map((row) => {
    const date = String(row.time_dimension ?? '')
    const matchingVolume = volumeDaily.find((volume) => volume.time_dimension === date)
    const matchingLatency = latencyDaily.find((latency) => latency.time_dimension === date)
    const avgValue = num(row.avg_value)
    const approxCsatPct = avgValue >= 5 ? 90 + (avgValue - 5) * 10 : 60 + avgValue * 6
    return {
      date,
      csat: Number(approxCsatPct.toFixed(2)),
      csatRated: num(matchingVolume?.count_count),
      latencyP95: Number((num(matchingLatency?.p95_latency) / 1000).toFixed(2)),
      costPerDoubt: 0,
      totalQueries: num(matchingVolume?.count_count),
      defectRate: 0,
      judgeAcademicPass: undefined,
      judgeExperiencePass: undefined,
      compositeSatisfaction: Number((approxCsatPct - 1.5).toFixed(2)),
    }
  })
  return {
    value: points,
    provenance: sbProv('Supabase Langfuse CSAT daily snapshot, mapped to %. Judge series remains excluded from prod confidence.', state.value.fetchedAt),
  }
}

export function useSupabaseEngineeringLangfuse(): {
  northStar: Sourced<typeof engineeringNorthStar.value>
  latencySpans: Sourced<typeof engineeringLatencySpans.value>
} {
  const state = useSupabaseLangfuseSnapshots()
  const volumeDaily = unwrapSnapshot<LfMetricRow>(state.value.snapshots['13_volume_daily'])
  const latencyDaily = unwrapSnapshot<LfMetricRow>(state.value.snapshots['14_latency_daily'])
  const modelMix = unwrapSnapshot<LfMetricRow>(state.value.snapshots['16_model_mix'])
  const tokensDaily = unwrapSnapshot<LfMetricRow>(state.value.snapshots['22_tokens_daily'])
  const latencyByName = unwrapSnapshot<LfMetricRow>(state.value.snapshots['11_latency_percentiles'])

  if (volumeDaily.length === 0 && latencyDaily.length === 0 && modelMix.length === 0 && latencyByName.length === 0) {
    return { northStar: engineeringNorthStar, latencySpans: engineeringLatencySpans }
  }

  const volume = dailyVolumeKpi(volumeDaily)
  const latency = latencyKpi(latencyDaily)
  const cost = costKpi(modelMix)
  const spans = latencyByName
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
      ].includes(String(row.name)),
    )
    .map((row) => ({
      name: String(row.name),
      count: num(row.count_count),
      p50s: num(row.p50_latency) / 1000,
      p90s: num(row.p90_latency) / 1000,
      p95s: num(row.p95_latency) / 1000,
      p99s: num(row.p99_latency) / 1000,
    }))
  return {
    northStar: {
      value: {
        volume,
        latency,
        cost,
        tokens: tokensDaily.slice(-7).map((row) => ({
          date: String(row.time_dimension ?? ''),
          input: num(row.sum_inputTokens),
          output: num(row.sum_outputTokens),
          total: num(row.sum_totalTokens),
        })),
      },
      provenance: sbProv('Supabase Langfuse volume, latency, cost, and token snapshots.', state.value.fetchedAt),
    },
    latencySpans: {
      value: spans.length > 0 ? spans : engineeringLatencySpans.value,
      provenance: sbProv('Supabase Langfuse observation latency percentiles by span.', state.value.fetchedAt),
    },
  }
}

function unwrapSnapshot<T>(payload: unknown): T[] {
  const envelope = payload as { body?: { data?: T[] }; data?: T[] } | undefined
  return envelope?.body?.data ?? envelope?.data ?? []
}

function num(value: unknown): number {
  if (value === null || value === undefined) return 0
  if (typeof value === 'number') return value
  return Number(value) || 0
}

function fmtCount(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`
  return String(value)
}

function dailyVolumeKpi(rows: LfMetricRow[]): KPI {
  const series = rows.map((row) => num(row.count_count))
  const total = series.reduce((sum, value) => sum + value, 0)
  const recent7 = series.slice(-7).reduce((sum, value) => sum + value, 0)
  const previous7 = series.slice(-14, -7).reduce((sum, value) => sum + value, 0)
  const delta = previous7 > 0 ? ((recent7 - previous7) / previous7) * 100 : 0
  return {
    id: 'queries',
    label: 'Queries (30d)',
    value: fmtCount(total),
    numericValue: total,
    delta: Number(delta.toFixed(1)),
    trend: delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat',
    status: 'green',
    hint: `${fmtCount(recent7)} last 7d · ${fmtCount(previous7)} prior 7d`,
    sparkline: series,
    layer: 'engineering',
  }
}

function latencyKpi(rows: LfMetricRow[]): KPI {
  const series = rows.map((row) => num(row.p95_latency) / 1000)
  const recent = series.slice(-7)
  const recentAvg = recent.length ? recent.reduce((sum, value) => sum + value, 0) / recent.length : 0
  return {
    id: 'latency',
    label: 'Latency p95 (Langfuse)',
    value: `${recentAvg.toFixed(2)}s`,
    numericValue: recentAvg,
    unit: 's',
    trend: 'flat',
    status: recentAvg <= 8 ? 'green' : recentAvg <= 12 ? 'yellow' : 'red',
    target: '≤ 8.0s',
    hint: `Span: video_co_pilot — overall pipeline. ${recent.length}d avg.`,
    sparkline: series.slice(-30),
    layer: 'engineering',
    ruleId: 'rule-latency-p95',
  }
}

function costKpi(rows: LfMetricRow[]): KPI {
  const totalCost = rows.reduce((sum, row) => sum + num(row.sum_totalCost), 0)
  const totalCount = rows.reduce((sum, row) => sum + num(row.count_count), 0)
  const inr = totalCount > 0 ? (totalCost / totalCount) * 86 : 0
  return {
    id: 'cost',
    label: 'LLM cost / call (Langfuse)',
    value: inr > 0 ? `₹${inr.toFixed(2)}` : '—',
    numericValue: inr,
    unit: '₹',
    trend: 'flat',
    status: inr === 0 ? 'yellow' : inr <= 1.4 ? 'green' : inr <= 2.0 ? 'yellow' : 'red',
    target: '≤ ₹1.40',
    hint: inr === 0 ? 'Cost ingestion appears off. Enable Langfuse cost calculation.' : `Last 14d, ${fmtCount(totalCount)} generations, $${totalCost.toFixed(2)} total.`,
    layer: 'engineering',
  }
}

type LfRecentTrace = {
  id: string
  timestamp: string
  input?: unknown
  metadata?: Record<string, unknown> | null
  userId?: string | null
  sessionId?: string | null
  tags?: string[]
  scores?: Array<{ name: string; value: number | string; dataType: string }>
}

function extractTrace(trace: LfRecentTrace): ExtractedTrace {
  const kw = (trace.input as { kwargs?: Record<string, unknown> })?.kwargs ?? {}
  const req = (kw.request as Record<string, unknown>) ?? {}
  const af = (req.additional_fields as Record<string, unknown>) ?? {}
  const sm = (req.student_metadata as Record<string, unknown>) ?? {}
  const subjectArr = (af.subject as Array<{ subject: string }>) ?? []
  const chapterArr = (af.chapter as Array<{ chapter: string }>) ?? []
  return {
    id: trace.id,
    timestamp: trace.timestamp,
    user: `${(sm.first_name as string) ?? ''} ${(sm.last_name as string) ?? ''}`.trim() || (trace.userId ?? '—'),
    sessionId: trace.sessionId,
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
    tags: trace.tags ?? [],
    scores: trace.scores ?? [],
  }
}

function useSupabaseSourced<T>(fallback: Sourced<T>, loader: () => Promise<Sourced<T>>, tables: string[]): Sourced<T> {
  const [state, setState] = useState<Sourced<T>>(fallback)

  useEffect(() => {
    if (!supabase) return
    const client = supabase

    let alive = true
    loader()
      .then((next) => {
        if (alive) setState(next)
      })
      .catch(() => {
        if (alive) setState(fallback)
      })

    const channel = client.channel(realtimeTopic(tables))
    for (const table of tables) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        loader()
          .then((next) => {
            if (alive) setState(next)
          })
          .catch(() => {
            if (alive) setState(fallback)
          })
      })
    }
    channel.subscribe()

    return () => {
      alive = false
      client.removeChannel(channel)
    }
    // `loader` and `tables` are stable for the lifetime of each wrapper hook.
    // Keeping them out of the dependency array avoids re-subscribing on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fallback])

  return state
}

function useSupabaseArray<T>(fallback: T[], loader: () => Promise<T[]>, tables: string[]): T[] {
  const [state, setState] = useState<T[]>(fallback)

  useEffect(() => {
    if (!supabase) return
    const client = supabase
    let alive = true

    loader()
      .then((next) => {
        if (alive) setState(next)
      })
      .catch(() => {
        if (alive) setState(fallback)
      })

    const channel = client.channel(realtimeTopic(tables))
    for (const table of tables) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        loader()
          .then((next) => {
            if (alive) setState(next)
          })
          .catch(() => {
            if (alive) setState(fallback)
          })
      })
    }
    channel.subscribe()

    return () => {
      alive = false
      client.removeChannel(channel)
    }
    // `loader` and `tables` are stable for the lifetime of each wrapper hook.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fallback])

  return state
}

function realtimeTopic(tables: string[]): string {
  // Multiple hooks can listen to the same table set. Supabase requires each
  // subscribed channel instance to have its callbacks registered before
  // subscribe(), so give every hook instance its own topic.
  return `dashboard:${tables.join(':')}:${Math.random().toString(36).slice(2)}`
}
