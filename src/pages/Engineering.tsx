import { ArrowRight, CheckCircle2, Database, Gauge, RadioTower, ReceiptText } from 'lucide-react'
import type { ReactNode } from 'react'
import { Card, CardBody, CardHeader } from '@/components/Card'
import { DataSourceBadge } from '@/components/DataSourceBadge'
import { KPICard } from '@/components/KPICard'
import { LayerTag } from '@/components/LayerTag'
import { LinkedToolsStrip } from '@/components/LinkedToolsStrip'
import { PageHeader } from '@/components/PageHeader'
import { RuleBadge } from '@/components/RuleBadge'
import {
  afterClassEnd,
  missingImageAnalysis,
  transcriptPresence,
} from '@/data/source'
import { useSupabaseEngineeringLangfuse } from '@/data/supabaseSource'
import type { KPI } from '@/data/mockData'

export function Engineering() {
  const { northStar: engineeringNorthStar, latencySpans: engineeringLatencySpans } = useSupabaseEngineeringLangfuse()
  const northStar = [
    engineeringNorthStar.value.volume,
    engineeringNorthStar.value.latency,
    engineeringNorthStar.value.cost,
  ].filter((kpi): kpi is KPI => Boolean(kpi))

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="Is the system technically healthy?"
          sub="Engineering health for Ask AI: latency, delivery, cost, context capture, image defects, and the Metabase-backed reliability cuts."
          layer="engineering"
        />
        <LinkedToolsStrip
          context="Engineering drill-out"
          links={[
            { id: 'langfuse', label: 'Langfuse · spans', href: 'https://cloud.langfuse.com/project/cmkw7vxej0002ad0735cqhx09/traces', hint: 'Trace spans, cost, latency' },
            { id: 'metabase', label: 'Metabase · engineering', href: 'https://metabase-raven-data.penpencil.co/', hint: 'Raven / Metabase production queries' },
            { id: 'slack', label: '#chakra-ai-product-ds', href: 'https://pwapp.slack.com/archives/C08CHAKRA', hint: 'Engineering alert threads' },
          ]}
        />
      </div>

      <Card>
        <CardHeader
          title="North-star engineering health"
          hint="From the Engineering Performance Dashboard PRD: p95 latency, delivery success, cost per successful query. Delivery success still needs explicit stream-success instrumentation."
          action={<DataSourceBadge provenance={engineeringNorthStar.provenance} />}
        />
        <CardBody className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {northStar.map((kpi) => (
            <KPICard key={kpi.id} kpi={kpi} provenance={engineeringNorthStar.provenance} />
          ))}
        </CardBody>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Latency by pipeline stage"
            hint="The PRD asks for Client→Gateway→Orchestrator→LLM→Post-processing→Client. Langfuse currently exposes server-side spans; client render still needs FE event instrumentation."
            action={
              <div className="flex items-center gap-2">
                <DataSourceBadge provenance={engineeringLatencySpans.provenance} />
                <RuleBadge ruleId="rule-latency-p95" label="p95" />
              </div>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-left text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
                  <th className="px-5 py-3 font-medium">Span</th>
                  <th className="px-2 py-3 font-medium text-right">Count</th>
                  <th className="px-2 py-3 font-medium text-right">P50</th>
                  <th className="px-2 py-3 font-medium text-right">P90</th>
                  <th className="px-2 py-3 font-medium text-right">P95</th>
                  <th className="px-5 py-3 font-medium text-right">P99</th>
                </tr>
              </thead>
              <tbody>
                {engineeringLatencySpans.value.map((row) => (
                  <tr key={row.name} className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-bg-card-hover)]">
                    <td className="px-5 py-3 font-mono text-[var(--color-fg)]">{row.name}</td>
                    <td className="px-2 py-3 text-right tabular text-[var(--color-fg-muted)]">{row.count.toLocaleString()}</td>
                    <td className="px-2 py-3 text-right tabular text-[var(--color-fg-muted)]">{row.p50s.toFixed(2)}s</td>
                    <td className="px-2 py-3 text-right tabular text-[var(--color-fg-muted)]">{row.p90s.toFixed(2)}s</td>
                    <td className={`px-2 py-3 text-right tabular ${row.p95s > 8 ? 'text-[var(--color-danger)]' : 'text-[var(--color-success)]'}`}>{row.p95s.toFixed(2)}s</td>
                    <td className="px-5 py-3 text-right tabular text-[var(--color-fg-muted)]">{row.p99s.toFixed(2)}s</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Instrumentation gaps"
            hint="What the engineering page cannot prove yet."
            action={<LayerTag layer="engineering" />}
          />
          <CardBody>
            <ul className="space-y-3 text-sm">
              <Gap icon={<RadioTower />} title="Delivery success rate" body="Need explicit stream success/fail/first-attempt events, not just Langfuse span completion." />
              <Gap icon={<Gauge />} title="Client render time" body="Need response_render_started/completed joined to trace or query id." />
              <Gap icon={<ReceiptText />} title="Cost per successful query" body="Need success denominator and TTS cost joined to LLM cost." />
              <Gap icon={<Database />} title="Transcript presence" body="isTranscriptPresent=false is evaluable today, but it is not yet surfaced as a first-class panel." />
            </ul>
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <MissingImageCard />
        <Card>
          <CardHeader
            title="After-class-end split"
            hint="Metabase-backed verification for stale live/replay behaviour. Empty until 05_after_class_end.json is pasted."
            action={<DataSourceBadge provenance={afterClassEnd.provenance} />}
          />
          <CardBody>
            {afterClassEnd.value.length === 0 ? (
              <p className="text-sm leading-relaxed text-[var(--color-fg-muted)]">
                Awaiting Metabase paste. This panel should distinguish recorded, live during class, and live after scheduled end time.
                It validates whether missing image rows are real stream defects or replay/stale-flag behaviour.
              </p>
            ) : (
              <div className="space-y-2">
                {afterClassEnd.value.map((row) => (
                  <div key={row.bucket} className="flex items-center justify-between rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2">
                    <span className="font-mono text-xs text-[var(--color-fg)]">{row.bucket}</span>
                    <span className="text-xs tabular text-[var(--color-fg-muted)]">{row.queries.toLocaleString()} queries · {row.image_missing_pct?.toFixed(2) ?? '—'}% missing image</span>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Transcript presence: grounding quality"
          hint="Transcript context should improve answer grounding. This cut shows CSAT and downvote deltas by source, model, and transcript availability."
          action={<DataSourceBadge provenance={transcriptPresence.provenance} />}
        />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] text-left text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
                <th className="px-5 py-3 font-medium">Source</th>
                <th className="px-2 py-3 font-medium">Model</th>
                <th className="px-2 py-3 font-medium">Transcript</th>
                <th className="px-2 py-3 font-medium text-right">Queries</th>
                <th className="px-2 py-3 font-medium text-right">Rated</th>
                <th className="px-2 py-3 font-medium text-right">CSAT</th>
                <th className="px-5 py-3 font-medium text-right">Downvote</th>
              </tr>
            </thead>
            <tbody>
              {transcriptPresence.value.map((row) => (
                <tr
                  key={`${row.doubt_source}-${row.model}-${row.transcript_present}`}
                  className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-bg-card-hover)]"
                >
                  <td className="px-5 py-3 font-mono text-[var(--color-fg)]">{row.doubt_source}</td>
                  <td className="px-2 py-3 font-mono text-[var(--color-fg-muted)]">{row.model}</td>
                  <td className="px-2 py-3">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
                        row.transcript_present
                          ? 'border-[var(--color-success)]/30 bg-[var(--color-success)]/10 text-[var(--color-success)]'
                          : 'border-[var(--color-warning)]/30 bg-[var(--color-warning)]/10 text-[var(--color-warning)]'
                      }`}
                    >
                      {row.transcript_present ? 'present' : 'missing'}
                    </span>
                  </td>
                  <td className="px-2 py-3 text-right tabular text-[var(--color-fg-muted)]">{row.queries.toLocaleString()}</td>
                  <td className="px-2 py-3 text-right tabular text-[var(--color-fg-muted)]">{row.rated.toLocaleString()}</td>
                  <td className="px-2 py-3 text-right tabular text-[var(--color-fg)]">{row.csat_pct !== null ? `${row.csat_pct.toFixed(2)}%` : '—'}</td>
                  <td className="px-5 py-3 text-right tabular text-[var(--color-fg-muted)]">{row.downvote_pct !== null ? `${row.downvote_pct.toFixed(2)}%` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <CardBody>
          <p className="text-xs leading-relaxed text-[var(--color-fg-muted)]">
            Early read: transcript-present cohorts show higher CSAT for both Lecture and OTT. This should become a first-class reliability SLO,
            not just a hidden metadata field.
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Engineering evaluation backlog"
          hint="Panels that make this tab production-grade."
          action={<LayerTag layer="engineering" />}
        />
        <CardBody className="grid gap-3 md:grid-cols-2">
          <Backlog title="Wire Metabase / Raven JSON refresh" body="Use npm run mb:fetch with /api/dataset once an approved session cookie or service account is available." />
          <Backlog title="Transcript presence panel" body="Track isTranscriptPresent by source, subject, class, model, and CSAT. This is a grounding-quality signal." />
          <Backlog title="Stream reliability panel" body="Count stream_request_started, stream_completed_successfully, stream_connection_failed, stream_response_truncated, stop_button_click." />
          <Backlog title="LaTeX render failures" body="Use copilot_latex_render_failed and CSP/font issues to monitor formula readability." />
        </CardBody>
      </Card>
    </div>
  )
}

function MissingImageCard() {
  const m = missingImageAnalysis.value
  return (
    <Card>
      <CardHeader
        title="Missing image URL: engineering read"
        hint="This belongs in Engineering because it is an image/context-capture reliability issue."
        action={<DataSourceBadge provenance={missingImageAnalysis.provenance} />}
      />
      <CardBody>
        <div className="grid grid-cols-2 gap-3">
          <Metric label="Real defect rate" value={m.realDefectRate} tone="ok" />
          <Metric label="Healthy live rows" value={`${m.healthyLiveRowsPct}%`} tone="ok" />
          <Metric label="Live + mic missing image" value={`${m.liveMicMissingImagePct}%`} tone="warn" />
          <Metric label="Recorded missing image" value={`${m.recordedMissingImagePct}%`} tone="ok" />
        </div>
        <div className="mt-4 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3 text-xs leading-relaxed text-[var(--color-fg-muted)]">
          The 1% headline overstates the bug. Most rows are healthy live rows where the stream URL is in <code>chunk_url</code>,
          and many questions do not need an image at all. The true engineering fixes split into start-of-class fallback and
          post-class replay/stale-flag handling.
        </div>
      </CardBody>
    </Card>
  )
}

function Metric({ label, value, tone = 'ok' }: { label: string; value: string; tone?: 'ok' | 'warn' }) {
  return (
    <div className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">{label}</div>
      <div className={tone === 'warn' ? 'mt-1 text-lg font-semibold text-[var(--color-warning)]' : 'mt-1 text-lg font-semibold text-[var(--color-fg)]'}>{value}</div>
    </div>
  )
}

function Gap({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 text-[var(--color-warning)]">{icon}</span>
      <span>
        <span className="block font-medium text-[var(--color-fg)]">{title}</span>
        <span className="text-xs leading-relaxed text-[var(--color-fg-muted)]">{body}</span>
      </span>
    </li>
  )
}

function Backlog({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex gap-3 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3">
      <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-[var(--color-success)]" />
      <div>
        <div className="text-sm font-medium text-[var(--color-fg)]">{title}</div>
        <div className="mt-1 text-xs leading-relaxed text-[var(--color-fg-muted)]">{body}</div>
      </div>
      <ArrowRight className="ml-auto mt-0.5 h-4 w-4 flex-shrink-0 text-[var(--color-fg-subtle)]" />
    </div>
  )
}
