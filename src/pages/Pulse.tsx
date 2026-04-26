import { ArrowRight } from 'lucide-react'
import { Card, CardBody, CardHeader } from '@/components/Card'
import { KPICard } from '@/components/KPICard'
import { TrendChart } from '@/components/TrendChart'
import { LayerStatusGrid } from '@/components/LayerStatusGrid'
import { AlertFeed } from '@/components/AlertFeed'
import { LinkedToolsStrip } from '@/components/LinkedToolsStrip'
import { PageHeader } from '@/components/PageHeader'
import { RuleBadge } from '@/components/RuleBadge'
import { SnapshotBanner } from '@/components/SnapshotBanner'
import { DataSourceBadge } from '@/components/DataSourceBadge'
import {
  alertProvenance,
  dailyTrend,
  productionKPIs,
  rubric,
  rubricBreakdown,
} from '@/data/source'
import { Link } from 'react-router-dom'

export function Pulse() {
  const topRubric = [...rubricBreakdown].sort((a, b) => b.count7d - a.count7d).slice(0, 4)

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="Anything red right now?"
          sub="Ten-second triage. Four layer tiles, six KPIs, the live alert feed. Each metric carries its data source + threshold-to-Slack rule."
        />
        <LinkedToolsStrip context="Pulse drill-out" />
      </div>

      <SnapshotBanner />

      {/* Layer status — the 10s answer */}
      <LayerStatusGrid />

      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        {productionKPIs.map((entry) => (
          <KPICard key={entry.value.id} kpi={entry.value} provenance={entry.provenance} />
        ))}
      </div>

      {/* Alert feed + Quality trend */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader
            title="Live alert feed"
            hint="Last 5 fires across all layers — each row links to its Slack thread."
            action={
              <div className="flex items-center gap-2">
                <DataSourceBadge provenance={alertProvenance} />
                <span className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
                  #chakra-ai-product-ds
                </span>
              </div>
            }
          />
          <div className="max-h-[460px] overflow-y-auto">
            <AlertFeed limit={5} />
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Quality trend"
            hint="CSAT (solid) — Langfuse `csat` daily avg_value mapped to %. Judge series unblocks when one Langfuse evaluation rule fires."
            action={
              <div className="flex items-center gap-2">
                <DataSourceBadge provenance={dailyTrend.provenance} />
                <Link
                  to="/quality"
                  className="inline-flex items-center gap-1 text-[11px] text-[var(--color-fg-muted)] transition-colors hover:text-[var(--color-fg)]"
                >
                  Open Quality <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            }
          />
          <CardBody>
            <TrendChart
              data={dailyTrend.value}
              yDomain={[80, 96]}
              yFormatter={(v) => `${v.toFixed(0)}%`}
              series={[
                { key: 'csat', label: 'CSAT', color: 'oklch(0.65 0.19 280)' },
                { key: 'judgeAcademicPass', label: 'Judge: Academic Pass', color: 'oklch(0.72 0.18 145)', dashed: true },
                { key: 'judgeExperiencePass', label: 'Judge: Experience Pass', color: 'oklch(0.78 0.15 78)', dashed: true },
              ]}
            />
            <div className="mt-2 flex items-center gap-4 text-[11px] text-[var(--color-fg-muted)]">
              <Legend color="oklch(0.65 0.19 280)" label="CSAT (Langfuse)" />
              <Legend color="oklch(0.72 0.18 145)" label="Judge: Academic Pass" dashed />
              <Legend color="oklch(0.78 0.15 78)" label="Judge: Experience Pass" dashed />
              <span className="ml-auto text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
                Judge lights up after one Langfuse evaluation rule fires Master Judge v7
              </span>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Top failure modes — rubric snippet */}
      <Card>
        <CardHeader
          title="Top failure modes (last 7 days)"
          hint="From the locked SME rubric. Counts are mocked until one Langfuse evaluation rule fires Master Judge v7 — the prompt is deployed (v7 production label) but no rules currently wired."
          action={
            <div className="flex items-center gap-2">
              <DataSourceBadge provenance={rubric.provenance} />
              <RuleBadge ruleId="rule-rubric-tag-spike" label="tag spike" />
              <Link
                to="/quality"
                className="inline-flex items-center gap-1 text-[11px] text-[var(--color-fg-muted)] transition-colors hover:text-[var(--color-fg)]"
              >
                Full rubric <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          }
        />
        <CardBody className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {topRubric.map((t) => (
            <div
              key={t.code}
              className="flex flex-col gap-1.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2.5"
            >
              <div className="flex items-center justify-between">
                <code className="rounded border border-[var(--color-border)] bg-[var(--color-bg-card)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--color-fg-muted)]">
                  {t.code}
                </code>
                <span
                  className={`rounded-full border px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide ${
                    t.band === 'FAIL'
                      ? 'border-[var(--color-danger)]/30 bg-[var(--color-danger)]/10 text-[var(--color-danger)]'
                      : 'border-[var(--color-warning)]/30 bg-[var(--color-warning)]/10 text-[var(--color-warning)]'
                  }`}
                >
                  {t.band}
                </span>
              </div>
              <div className="text-sm font-medium text-[var(--color-fg)]">{t.name}</div>
              <div className="flex items-baseline gap-2">
                <span className="tabular text-lg font-semibold text-[var(--color-fg)]">{t.count7d}</span>
                <span className="text-[10px] tabular text-[var(--color-fg-subtle)]">
                  base {t.baseline7d} · {t.axial}
                </span>
              </div>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  )
}

function Legend({ color, label, dashed = false }: { color: string; label: string; dashed?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className="inline-block h-0.5 w-4"
        style={{
          background: dashed ? `repeating-linear-gradient(to right, ${color} 0 4px, transparent 4px 8px)` : color,
        }}
      />
      {label}
    </span>
  )
}
