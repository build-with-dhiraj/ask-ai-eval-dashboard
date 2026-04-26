import { ExternalLink, Hash, Search, MessageSquare } from 'lucide-react'
import type { AlertRule } from '@/data/mockData'
import { alertEvents } from '@/data/mockData'
import { LayerTag } from './LayerTag'

const sevColor: Record<AlertRule['severity'], string> = {
  high: 'text-[var(--color-danger)] bg-[var(--color-danger)]/10 border-[var(--color-danger)]/30',
  med: 'text-[var(--color-warning)] bg-[var(--color-warning)]/10 border-[var(--color-warning)]/30',
  low: 'text-[var(--color-fg-muted)] bg-[var(--color-bg-elevated)] border-[var(--color-border)]',
}

export function RuleBadgePopover({ rule, onClose }: { rule: AlertRule; onClose?: () => void }) {
  const recent = alertEvents.filter((e) => e.ruleId === rule.id).slice(0, 5)
  return (
    <div
      className="z-50 w-[360px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4 shadow-xl"
      role="dialog"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <LayerTag layer={rule.layer} />
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${sevColor[rule.severity]}`}
            >
              {rule.severity.toUpperCase()}
            </span>
          </div>
          <h4 className="mt-2 text-sm font-medium text-[var(--color-fg)]">{rule.metric}</h4>
          <p className="mt-0.5 text-xs text-[var(--color-fg-muted)]">{rule.description}</p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Close"
            className="text-[var(--color-fg-subtle)] hover:text-[var(--color-fg)]"
          >
            ×
          </button>
        )}
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
        <div className="rounded border border-[var(--color-border)] bg-[var(--color-bg-card)] p-2">
          <dt className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">Threshold</dt>
          <dd className="mt-0.5 tabular text-[var(--color-fg)]">{rule.threshold}</dd>
        </div>
        <div className="rounded border border-[var(--color-border)] bg-[var(--color-bg-card)] p-2">
          <dt className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">Owner</dt>
          <dd className="mt-0.5 font-mono text-[var(--color-fg)]">{rule.owner}</dd>
        </div>
        <div className="rounded border border-[var(--color-border)] bg-[var(--color-bg-card)] p-2">
          <dt className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">Channel</dt>
          <dd className="mt-0.5 inline-flex items-center gap-1 font-mono text-[var(--color-fg)]">
            <Hash className="h-3 w-3" /> {rule.channel.replace(/^#/, '')}
          </dd>
        </div>
        <div className="rounded border border-[var(--color-border)] bg-[var(--color-bg-card)] p-2">
          <dt className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">Fires (7d)</dt>
          <dd className="mt-0.5 tabular text-[var(--color-fg)]">{rule.fireCount7d}</dd>
        </div>
      </dl>

      {recent.length > 0 ? (
        <div className="mt-3">
          <div className="mb-1 text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
            Last {recent.length} fires
          </div>
          <ul className="space-y-1">
            {recent.map((e) => (
              <li
                key={e.id}
                className="flex items-center justify-between gap-2 rounded border border-[var(--color-border)] bg-[var(--color-bg-card)] px-2 py-1.5 text-[11px]"
              >
                <div className="min-w-0">
                  <div className="truncate text-[var(--color-fg)]">{e.value}</div>
                  <div className="text-[10px] tabular text-[var(--color-fg-subtle)]">{fmtDate(e.firedAt)} · {e.surface}</div>
                </div>
                <a
                  href={e.slackPermalink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-0.5 text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]"
                  aria-label="Open Slack thread"
                >
                  <MessageSquare className="h-3 w-3" />
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="mt-3 text-[11px] text-[var(--color-fg-subtle)]">No fires in the last 7 days.</p>
      )}

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--color-border)] pt-2 text-[11px]">
        <a
          className="inline-flex items-center gap-1 text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]"
          href="https://cloud.langfuse.com/project/video-co-pilot/traces"
          target="_blank"
          rel="noreferrer"
        >
          <Search className="h-3 w-3" /> Langfuse traces
        </a>
        <a
          className="inline-flex items-center gap-1 text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]"
          href="https://metabase.pwapp.in/dashboard/ask-ai"
          target="_blank"
          rel="noreferrer"
        >
          Metabase panel
        </a>
        <a
          className="inline-flex items-center gap-1 text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]"
          href={recent[0]?.slackPermalink ?? `https://pwapp.slack.com/archives/C08CHAKRA`}
          target="_blank"
          rel="noreferrer"
        >
          <MessageSquare className="h-3 w-3" /> Slack thread
        </a>
      </div>
    </div>
  )
}

function fmtDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleString('en-IN', {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}
