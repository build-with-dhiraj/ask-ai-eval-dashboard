import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import type { BehaviouralSignal } from '@/data/mockData'
import { Card } from './Card'
import { Sparkline } from './Sparkline'
import { StatusDot } from './StatusDot'
import { RuleBadge } from './RuleBadge'
import { cn } from '@/lib/utils'

const colorByStatus: Record<NonNullable<BehaviouralSignal['status']>, string> = {
  green: 'oklch(0.72 0.18 145)',
  yellow: 'oklch(0.78 0.15 78)',
  red: 'oklch(0.65 0.22 25)',
}

export function BehaviouralSignalCard({ signal }: { signal: BehaviouralSignal }) {
  const ArrowIcon = signal.trend === 'up' ? ArrowUpRight : signal.trend === 'down' ? ArrowDownRight : Minus
  const goingWrong = signal.trend === 'up'
  const deltaPp = (signal.currentRate - signal.baselineRate).toFixed(1)
  const deltaColor = goingWrong ? 'text-[var(--color-danger)]' : 'text-[var(--color-success)]'

  return (
    <Card hover>
      <div className="flex flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <StatusDot status={signal.status} />
              <span className="truncate text-[11px] font-medium uppercase tracking-wide text-[var(--color-fg-muted)]">
                {signal.name}
              </span>
            </div>
          </div>
          {signal.ruleId && <RuleBadge ruleId={signal.ruleId} />}
        </div>

        <div className="flex items-baseline gap-2">
          <span className="tabular text-3xl font-semibold tracking-tight text-[var(--color-fg)]">
            {signal.currentRate.toFixed(1)}%
          </span>
          <span className={cn('inline-flex items-center gap-0.5 text-xs tabular', deltaColor)}>
            <ArrowIcon className="h-3 w-3" />
            {Math.abs(Number(deltaPp))}pp
          </span>
          <span className="ml-auto text-[10px] tabular text-[var(--color-fg-subtle)]">
            base {signal.baselineRate.toFixed(1)}%
          </span>
        </div>

        <Sparkline data={signal.sparkline} color={colorByStatus[signal.status]} height={32} />

        <p className="text-[11px] leading-relaxed text-[var(--color-fg-muted)]">{signal.oneLiner}</p>

        <div className="grid grid-cols-2 gap-2 border-t border-[var(--color-border)] pt-3 text-[10px]">
          <div>
            <div className="uppercase tracking-wider text-[var(--color-fg-subtle)]">Most-affected</div>
            <div className="mt-0.5 truncate text-[var(--color-fg-muted)]" title={signal.mostAffectedChapter}>
              {signal.mostAffectedChapter}
            </div>
          </div>
          <div>
            <div className="uppercase tracking-wider text-[var(--color-fg-subtle)]">Linked rubric tag</div>
            <div className="mt-0.5 font-mono text-[var(--color-fg-muted)]">
              {signal.linkedRubricTag.code} · {signal.linkedRubricTag.name}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[10px] text-[var(--color-fg-subtle)]">
          <span className="uppercase tracking-wider">FE event</span>
          <code className="rounded border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--color-fg-muted)]">
            {signal.feEventName}
          </code>
        </div>
      </div>
    </Card>
  )
}
