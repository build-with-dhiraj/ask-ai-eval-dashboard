import { useEffect, useMemo, useState } from 'react'
import { Database, RefreshCcw } from 'lucide-react'
import { useSupabaseSnapshotMeta } from '@/data/supabaseSource'

export function SnapshotBanner() {
  const snapshot = useSupabaseSnapshotMeta()
  const fetched = useMemo(() => new Date(snapshot.value.fetchedAt), [snapshot.value.fetchedAt])
  const fmt = fetched.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
  const [ageH, setAgeH] = useState<number | null>(null)
  useEffect(() => {
    const tick = () => setAgeH(Math.floor((Date.now() - fetched.getTime()) / 3_600_000))
    tick()
    const i = setInterval(tick, 60_000)
    return () => clearInterval(i)
  }, [fetched])
  const stale = ageH !== null && ageH > 24
  const ageLabel = ageH === null ? '—' : ageH < 1 ? 'fresh' : `${ageH}h old`
  return (
    <div
      className={`flex items-center gap-2 rounded-md border px-3 py-1.5 text-[11px] ${
        stale
          ? 'border-[var(--color-warning)]/30 bg-[var(--color-warning)]/5 text-[var(--color-warning)]'
          : 'border-[var(--color-border)] bg-[var(--color-bg-card)] text-[var(--color-fg-muted)]'
      }`}
    >
      <Database className="h-3.5 w-3.5" />
      <span className="font-medium">Langfuse snapshot</span>
      <span className="tabular">{fmt}</span>
      <span className="text-[var(--color-fg-subtle)]">·</span>
      <span className="tabular">{ageLabel}</span>
      <span className="ml-auto inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
        <RefreshCcw className="h-3 w-3" />
        Supabase cron refresh
      </span>
    </div>
  )
}
