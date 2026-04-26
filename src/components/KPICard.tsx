import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import type { KPI } from '@/data/mockData'
import type { Provenance } from '@/data/source'
import { Card } from './Card'
import { Sparkline } from './Sparkline'
import { StatusDot } from './StatusDot'
import { LayerTag } from './LayerTag'
import { RuleBadge } from './RuleBadge'
import { DataSourceBadge } from './DataSourceBadge'
import { cn } from '@/lib/utils'

const colorByStatus: Record<NonNullable<KPI['status']>, string> = {
  green: 'oklch(0.72 0.18 145)',
  yellow: 'oklch(0.78 0.15 78)',
  red: 'oklch(0.65 0.22 25)',
}

export function KPICard({ kpi, provenance }: { kpi: KPI; provenance?: Provenance }) {
  const ArrowIcon = kpi.trend === 'up' ? ArrowUpRight : kpi.trend === 'down' ? ArrowDownRight : Minus
  const positiveDirection =
    kpi.id === 'latency' || kpi.id === 'cost' || kpi.id === 'real-defect' || kpi.id === 'judge-csat-gap'
      ? kpi.trend === 'down'
      : kpi.trend === 'up'
  const deltaColor = positiveDirection ? 'text-[var(--color-success)]' : 'text-[var(--color-danger)]'

  return (
    <Card hover className="group">
      <div className="flex flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {kpi.status && <StatusDot status={kpi.status} />}
              <span className="truncate text-[11px] font-medium uppercase tracking-wide text-[var(--color-fg-muted)]">
                {kpi.label}
              </span>
            </div>
            {kpi.target && (
              <span className="mt-1 block text-[10px] text-[var(--color-fg-subtle)]">Target {kpi.target}</span>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {provenance && <DataSourceBadge provenance={provenance} size="xs" />}
            {kpi.layer && <LayerTag layer={kpi.layer} size="xs" />}
            {kpi.ruleId && <RuleBadge ruleId={kpi.ruleId} size="xs" />}
          </div>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="tabular text-3xl font-semibold tracking-tight text-[var(--color-fg)]">
            {kpi.value}
          </span>
          {kpi.delta !== undefined && (
            <span className={cn('inline-flex items-center gap-0.5 text-xs tabular', deltaColor)}>
              <ArrowIcon className="h-3 w-3" />
              {Math.abs(kpi.delta).toFixed(2)}
              {kpi.unit === '%' || kpi.unit === 'pp' ? 'pp' : '%'}
            </span>
          )}
        </div>

        {kpi.sparkline && (
          <Sparkline
            data={kpi.sparkline}
            color={kpi.status ? colorByStatus[kpi.status] : 'oklch(0.65 0.19 280)'}
            height={36}
          />
        )}

        {kpi.hint && (
          <p className="text-[11px] leading-relaxed text-[var(--color-fg-muted)]">{kpi.hint}</p>
        )}
      </div>
    </Card>
  )
}
