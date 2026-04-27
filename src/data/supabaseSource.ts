import { useEffect, useState } from 'react'
import { requireSupabase, supabase } from '@/lib/supabase'
import type { ExperimentImpact, MetricContract, Provenance, ResearchTheme, Sourced } from './source'
import { experiments, metricContracts, productionKPIs, studentVoiceThemes } from './source'
import type { KPI } from './mockData'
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

    const channel = client.channel(`dashboard:${tables.join(':')}`)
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

    const channel = client.channel(`dashboard:${tables.join(':')}`)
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
