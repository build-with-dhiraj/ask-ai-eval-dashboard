import { useMemo, useRef, useState } from 'react'
import { AlertTriangle, CheckCircle2, FileUp, RefreshCcw, RotateCcw, XCircle } from 'lucide-react'
import { Card, CardBody, CardHeader } from '@/components/Card'
import { DataSourceBadge } from '@/components/DataSourceBadge'
import { LayerTag } from '@/components/LayerTag'
import { LinkedToolsStrip } from '@/components/LinkedToolsStrip'
import { PageHeader } from '@/components/PageHeader'
import type { ExperimentImpact, ExperimentStatus } from '@/data/source'
import { useSupabaseExperiments } from '@/data/supabaseSource'

const statusLabels: Record<ExperimentStatus, string> = {
  active: 'Active',
  needs_decision: 'Needs decision',
  guardrail_breach: 'Guardrail breach',
  shipped: 'Shipped',
  rolled_back: 'Rolled back',
  inconclusive: 'Inconclusive',
}

export function Experiments() {
  const experiments = useSupabaseExperiments()
  const experimentInput = useRef<HTMLInputElement>(null)
  const [selectedFile, setSelectedFile] = useState<string | null>(null)
  const [refreshState, setRefreshState] = useState<'idle' | 'refreshed'>('idle')
  const [statusFilter, setStatusFilter] = useState<ExperimentStatus | 'all'>('all')

  const rows = useMemo(() => {
    if (statusFilter === 'all') return experiments.value
    return experiments.value.filter((exp) => exp.status === statusFilter)
  }, [experiments.value, statusFilter])

  const counts = useMemo(() => {
    return experiments.value.reduce(
      (acc, exp) => {
        acc[exp.status] += 1
        return acc
      },
      {
        active: 0,
        needs_decision: 0,
        guardrail_breach: 0,
        shipped: 0,
        rolled_back: 0,
        inconclusive: 0,
      } as Record<ExperimentStatus, number>,
    )
  }, [experiments.value])

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="Which DS experiments need a decision?"
          sub="Decision workspace for model, prompt, classifier, context, latency, and TTS experiments. Every experiment should end in ship, scale, iterate, hold, rollback, or inconclusive."
          layer="experiments"
        />
        <LinkedToolsStrip
          context="Experiments drill-out"
          links={[
            { id: 'metabase', label: 'Metabase · experiments', href: 'https://metabase-raven-data.penpencil.co/', hint: 'Control/test readouts' },
            { id: 'langfuse', label: 'Langfuse · datasets', href: 'https://cloud.langfuse.com/project/cmkw7vxej0002ad0735cqhx09/datasets', hint: 'Offline run history' },
            { id: 'slack', label: '#chakra-ai-product-ds', href: 'https://pwapp.slack.com/archives/C0A3G5S2XT', hint: 'Experiment Slack evidence' },
          ]}
        />
      </div>

      <Card>
        <CardHeader
          title="Experiment control room"
          hint="Upload experiment metadata, refresh Metabase readouts, then use the decision cards below in weekly quality review."
          action={<DataSourceBadge provenance={experiments.provenance} />}
        />
        <CardBody className="space-y-4">
          <div className="grid gap-3 md:grid-cols-5">
            <StatusTile label="Active" value={counts.active} tone="blue" onClick={() => setStatusFilter('active')} active={statusFilter === 'active'} />
            <StatusTile label="Needs decision" value={counts.needs_decision} tone="warn" onClick={() => setStatusFilter('needs_decision')} active={statusFilter === 'needs_decision'} />
            <StatusTile label="Guardrail breach" value={counts.guardrail_breach} tone="red" onClick={() => setStatusFilter('guardrail_breach')} active={statusFilter === 'guardrail_breach'} />
            <StatusTile label="Shipped" value={counts.shipped} tone="green" onClick={() => setStatusFilter('shipped')} active={statusFilter === 'shipped'} />
            <StatusTile label="Rolled back" value={counts.rolled_back} tone="muted" onClick={() => setStatusFilter('rolled_back')} active={statusFilter === 'rolled_back'} />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={experimentInput}
              type="file"
              accept=".csv,text/csv,application/json,.json"
              className="hidden"
              onChange={(event) => setSelectedFile(event.target.files?.[0]?.name ?? null)}
            />
            <button
              type="button"
              onClick={() => experimentInput.current?.click()}
              className="inline-flex items-center gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--color-fg)] transition-colors hover:bg-[var(--color-bg-card-hover)]"
            >
              <FileUp className="h-3.5 w-3.5" />
              Add / Upload DS Experiment
            </button>
            <button
              type="button"
              onClick={() => setRefreshState('refreshed')}
              className="inline-flex items-center gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--color-fg)] transition-colors hover:bg-[var(--color-bg-card-hover)]"
            >
              <RefreshCcw className="h-3.5 w-3.5" />
              Refresh Experiment Metrics from Metabase
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className="inline-flex items-center gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs text-[var(--color-fg-muted)] transition-colors hover:text-[var(--color-fg)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Show all
            </button>
            {selectedFile && <span className="text-xs text-[var(--color-fg-muted)]">Selected: {selectedFile}</span>}
            {refreshState === 'refreshed' && (
              <span className="text-xs text-[var(--color-success)]">
                Readout refreshed locally. Run `npm run mb:fetch` for live Metabase JSON.
              </span>
            )}
          </div>
        </CardBody>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        {rows.map((experiment) => (
          <ExperimentCard key={experiment.id} experiment={experiment} />
        ))}
      </div>
    </div>
  )
}

function StatusTile({
  label,
  value,
  tone,
  onClick,
  active,
}: {
  label: string
  value: number
  tone: 'blue' | 'warn' | 'red' | 'green' | 'muted'
  onClick: () => void
  active: boolean
}) {
  const toneClass =
    tone === 'red'
      ? 'text-[var(--color-danger)]'
      : tone === 'warn'
        ? 'text-[var(--color-warning)]'
        : tone === 'green'
          ? 'text-[var(--color-success)]'
          : tone === 'blue'
            ? 'text-[oklch(0.78_0.17_280)]'
            : 'text-[var(--color-fg-muted)]'

  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border px-4 py-3 text-left transition-colors ${
        active ? 'border-[var(--color-border-strong)] bg-[var(--color-bg-card-hover)]' : 'border-[var(--color-border)] bg-[var(--color-bg-elevated)] hover:bg-[var(--color-bg-card-hover)]'
      }`}
    >
      <div className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">{label}</div>
      <div className={`mt-1 text-2xl font-semibold tabular ${toneClass}`}>{value}</div>
    </button>
  )
}

function ExperimentCard({ experiment }: { experiment: ExperimentImpact }) {
  const guardrailIcon =
    experiment.guardrail === 'pass' ? (
      <CheckCircle2 className="h-4 w-4 text-[var(--color-success)]" />
    ) : experiment.guardrail === 'breach' ? (
      <XCircle className="h-4 w-4 text-[var(--color-danger)]" />
    ) : (
      <AlertTriangle className="h-4 w-4 text-[var(--color-warning)]" />
    )

  return (
    <Card>
      <CardHeader
        title={experiment.name}
        hint={experiment.hypothesis}
        action={
          <div className="flex items-center gap-2">
            <LayerTag layer="experiments" size="xs" />
            <span className="rounded border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-2 py-0.5 text-[10px] uppercase tracking-wider text-[var(--color-fg-muted)]">
              {statusLabels[experiment.status]}
            </span>
          </div>
        }
      />
      <CardBody className="space-y-4">
        <div className="grid gap-3 md:grid-cols-3">
          <Readout label="CSAT delta" value={`${experiment.csatDelta > 0 ? '+' : ''}${experiment.csatDelta.toFixed(2)}pp`} tone={experiment.csatDelta >= 0 ? 'ok' : 'warn'} />
          <Readout label="Latency delta" value={`${experiment.latencyDeltaS > 0 ? '+' : ''}${experiment.latencyDeltaS.toFixed(2)}s`} tone={experiment.latencyDeltaS <= 0 ? 'ok' : 'warn'} />
          <Readout label="Cost delta" value={`${experiment.costDeltaPct > 0 ? '+' : ''}${experiment.costDeltaPct.toFixed(1)}%`} tone={experiment.costDeltaPct <= 0 ? 'ok' : 'warn'} />
        </div>
        <div className="grid gap-2 text-xs md:grid-cols-2">
          <KV label="Control" value={experiment.control} />
          <KV label="Test" value={experiment.test} />
          <KV label="Scope" value={experiment.scope} />
          <KV label="Rollout" value={experiment.rollout} />
          <KV label="Owner" value={experiment.owner} />
          <KV label="Reviewer" value={experiment.reviewer} />
          <KV label="Sample" value={`${experiment.sampleControl.toLocaleString()} / ${experiment.sampleTest.toLocaleString()}`} />
          <KV label="Decision" value={experiment.decision} />
        </div>
        <div className="flex items-start gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3">
          {guardrailIcon}
          <div>
            <div className="text-xs font-medium text-[var(--color-fg)]">Next action</div>
            <p className="mt-1 text-xs leading-relaxed text-[var(--color-fg-muted)]">{experiment.nextAction}</p>
            <p className="mt-1 text-[10px] text-[var(--color-fg-subtle)]">Source: {experiment.source}</p>
          </div>
        </div>
      </CardBody>
    </Card>
  )
}

function Readout({ label, value, tone }: { label: string; value: string; tone?: 'ok' | 'warn' }) {
  return (
    <div className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">{label}</div>
      <div className={`mt-1 text-lg font-semibold tabular ${tone === 'warn' ? 'text-[var(--color-warning)]' : 'text-[var(--color-success)]'}`}>{value}</div>
    </div>
  )
}

function KV({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1.5">
      <span className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">{label}</span>
      <span className="text-right text-[11px] text-[var(--color-fg-muted)]">{value}</span>
    </div>
  )
}
