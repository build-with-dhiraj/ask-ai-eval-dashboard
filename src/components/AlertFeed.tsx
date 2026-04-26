import { ExternalLink, AlertTriangle, TrendingDown, CheckCircle2 } from 'lucide-react'
import type { AlertEvent, AlertRule } from '@/data/mockData'
import { alertEvents, alertRules } from '@/data/mockData'
import { LayerTag } from './LayerTag'
import { cn } from '@/lib/utils'

const sevColor: Record<AlertRule['severity'], string> = {
  high: 'text-[var(--color-danger)] bg-[var(--color-danger)]/10 border-[var(--color-danger)]/30',
  med: 'text-[var(--color-warning)] bg-[var(--color-warning)]/10 border-[var(--color-warning)]/30',
  low: 'text-[var(--color-fg-muted)] bg-[var(--color-bg-elevated)] border-[var(--color-border)]',
}

const statusIcon: Record<AlertEvent['status'], typeof AlertTriangle> = {
  open: AlertTriangle,
  acked: TrendingDown,
  resolved: CheckCircle2,
}

const statusColor: Record<AlertEvent['status'], string> = {
  open: 'text-[var(--color-danger)]',
  acked: 'text-[var(--color-warning)]',
  resolved: 'text-[var(--color-success)]',
}

export function AlertFeed({ limit = 5, layer }: { limit?: number; layer?: string }) {
  const events = alertEvents
    .filter((e) => {
      if (!layer) return true
      const rule = alertRules.find((r) => r.id === e.ruleId)
      return rule?.layer === layer
    })
    .slice(0, limit)

  if (events.length === 0) {
    return (
      <div className="px-5 py-6 text-center text-xs text-[var(--color-fg-subtle)]">
        No alerts in the last 72h on this layer. Quiet is good.
      </div>
    )
  }

  return (
    <div>
      {events.map((e) => {
        const rule = alertRules.find((r) => r.id === e.ruleId)
        if (!rule) return null
        const Icon = statusIcon[e.status]
        const sev = sevColor[rule.severity]
        return (
          <a
            key={e.id}
            href={e.slackPermalink}
            target="_blank"
            rel="noreferrer"
            className="group grid grid-cols-[auto_1fr_auto] items-center gap-3 border-b border-[var(--color-border)] px-5 py-3.5 last:border-b-0 hover:bg-[var(--color-bg-card-hover)] transition-colors"
          >
            <div className={cn('flex h-7 w-7 items-center justify-center rounded-md border', sev)}>
              <Icon className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-medium text-[var(--color-fg)]">{rule.metric}</span>
                <LayerTag layer={rule.layer} size="xs" />
              </div>
              <p className="mt-0.5 truncate text-xs text-[var(--color-fg-muted)]" title={e.value}>
                {e.value}
              </p>
              <div className="mt-1 flex items-center gap-2 text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
                <span className={statusColor[e.status]}>{e.status}</span>
                <span>·</span>
                <span className="tabular">{fmtRelative(e.firedAt)}</span>
                <span>·</span>
                <span>{rule.owner}</span>
              </div>
            </div>
            <ExternalLink className="h-3.5 w-3.5 text-[var(--color-fg-subtle)] opacity-0 transition-opacity group-hover:opacity-100" />
          </a>
        )
      })}
    </div>
  )
}

function fmtRelative(iso: string): string {
  const now = new Date('2026-04-25T13:30:00+05:30').getTime()
  const t = new Date(iso).getTime()
  const diff = Math.max(0, now - t)
  const m = Math.floor(diff / 60000)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  return `${d}d ago`
}
