import type { Anomaly } from '@/data/mockData'
import { AlertTriangle, TrendingDown, ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'

const sevColor: Record<Anomaly['severity'], string> = {
  high: 'text-[var(--color-danger)] bg-[var(--color-danger)]/10 border-[var(--color-danger)]/30',
  med: 'text-[var(--color-warning)] bg-[var(--color-warning)]/10 border-[var(--color-warning)]/30',
  low: 'text-[var(--color-fg-muted)] bg-[var(--color-bg-elevated)] border-[var(--color-border)]',
}

export function AnomalyRow({ a }: { a: Anomaly }) {
  const Icon = a.severity === 'high' ? AlertTriangle : TrendingDown
  return (
    <div className="group grid grid-cols-[auto_1fr_auto] items-center gap-4 border-b border-[var(--color-border)] px-5 py-3.5 last:border-b-0 hover:bg-[var(--color-bg-card-hover)] transition-colors cursor-pointer">
      <div
        className={cn(
          'flex h-8 w-8 items-center justify-center rounded-md border',
          sevColor[a.severity],
        )}
      >
        <Icon className="h-3.5 w-3.5" />
      </div>

      <div className="min-w-0">
        <div className="flex items-center gap-2 text-sm font-medium text-[var(--color-fg)]">
          <span>{a.metric}</span>
          <span className="rounded border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-1.5 py-0.5 text-[10px] tabular text-[var(--color-fg-muted)]">
            {a.delta}
          </span>
        </div>
        <p className="mt-0.5 text-xs leading-relaxed text-[var(--color-fg-muted)]">{a.description}</p>
        <div className="mt-1.5 flex items-center gap-2 text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
          <span className="tabular">{a.detectedAt}</span>
          <span>·</span>
          <span>{a.surface}</span>
        </div>
      </div>

      <ArrowRight className="h-4 w-4 text-[var(--color-fg-subtle)] opacity-0 transition-opacity group-hover:opacity-100" />
    </div>
  )
}
