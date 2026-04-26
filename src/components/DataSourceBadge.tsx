import { useEffect, useRef, useState } from 'react'
import { Database, ClipboardPaste, Beaker, Pause, Lock, FlaskConical, MessageSquareText, RadioTower } from 'lucide-react'
import type { Provenance } from '@/data/source'
import { cn } from '@/lib/utils'

const meta: Record<
  Provenance['source'],
  { label: string; tone: string; icon: typeof Database; longLabel: string }
> = {
  'live-langfuse': {
    label: 'LIVE',
    longLabel: 'Live · Langfuse',
    tone: 'border-[var(--color-success)]/30 bg-[var(--color-success)]/10 text-[var(--color-success)]',
    icon: Database,
  },
  supabase: {
    label: 'SB LIVE',
    longLabel: 'Supabase · realtime',
    tone: 'border-[var(--color-success)]/30 bg-[var(--color-success)]/10 text-[var(--color-success)]',
    icon: Database,
  },
  'paste-metabase': {
    label: 'MB',
    longLabel: 'Paste · Metabase',
    tone: 'border-[oklch(0.65_0.19_280_/_0.30)] bg-[oklch(0.65_0.19_280_/_0.10)] text-[oklch(0.78_0.17_280)]',
    icon: ClipboardPaste,
  },
  mock: {
    label: 'MOCK',
    longLabel: 'Mock · seeded',
    tone: 'border-[var(--color-border)] bg-[var(--color-bg-elevated)] text-[var(--color-fg-muted)]',
    icon: Beaker,
  },
  pending: {
    label: 'PENDING',
    longLabel: 'Pending wire-up',
    tone: 'border-[var(--color-warning)]/30 bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
    icon: Pause,
  },
  static: {
    label: 'STATIC',
    longLabel: 'Hand-maintained',
    tone: 'border-[var(--color-border)] bg-[var(--color-bg-elevated)] text-[var(--color-fg-muted)]',
    icon: Lock,
  },
  experiment: {
    label: 'EXPERIMENT',
    longLabel: 'Experiment · config + readout',
    tone: 'border-[oklch(0.70_0.14_35_/_0.30)] bg-[oklch(0.70_0.14_35_/_0.10)] text-[oklch(0.82_0.12_35)]',
    icon: FlaskConical,
  },
  research: {
    label: 'RESEARCH',
    longLabel: 'Student research upload',
    tone: 'border-[oklch(0.68_0.12_315_/_0.30)] bg-[oklch(0.68_0.12_315_/_0.10)] text-[oklch(0.82_0.10_315)]',
    icon: MessageSquareText,
  },
  'instrumentation-required': {
    label: 'INSTRUMENTATION REQUIRED',
    longLabel: 'Instrumentation required',
    tone: 'border-[var(--color-warning)]/30 bg-[var(--color-warning)]/10 text-[var(--color-warning)]',
    icon: RadioTower,
  },
}

export function DataSourceBadge({
  provenance,
  size = 'sm',
}: {
  provenance: Provenance
  size?: 'sm' | 'xs'
}) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLSpanElement>(null)
  const m = meta[provenance.source]
  const Icon = m.icon

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  const fetchedAt = 'fetchedAt' in provenance ? provenance.fetchedAt : undefined

  return (
    <span ref={wrap} className="relative inline-flex">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setOpen((v) => !v)
        }}
        aria-label={`Data source: ${m.longLabel}`}
        className={cn(
          'inline-flex items-center gap-1 rounded border font-medium uppercase tracking-wide tabular',
          m.tone,
          size === 'xs' ? 'px-1 py-px text-[9px]' : 'px-1.5 py-0.5 text-[10px]',
        )}
      >
        <Icon className={size === 'xs' ? 'h-2.5 w-2.5' : 'h-3 w-3'} />
        <span>{m.label}</span>
      </button>
      {open && (
        <span className="absolute right-0 top-full z-40 mt-1.5 w-[280px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3 text-left shadow-xl">
          <div className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">Data source</div>
          <div className="mt-0.5 text-sm font-medium text-[var(--color-fg)]">{m.longLabel}</div>
          {fetchedAt && (
            <div className="mt-1 tabular text-[10px] text-[var(--color-fg-muted)]">
              Fetched {new Date(fetchedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
            </div>
          )}
          {provenance.note && (
            <p className="mt-2 text-[11px] leading-relaxed text-[var(--color-fg-muted)]">{provenance.note}</p>
          )}
        </span>
      )}
    </span>
  )
}
