import { useNavigate } from 'react-router-dom'
import type { LayerStatus } from '@/data/mockData'
import { layerStatuses } from '@/data/mockData'
import { StatusDot } from './StatusDot'
import { LayerTag } from './LayerTag'
import { ArrowRight } from 'lucide-react'

const layerRoutes: Record<string, string | null> = {
  engineering: null, // linked-out (Metabase / Langfuse)
  behavioural: '/behavioural',
  quality: '/quality',
  'production-eval': '/production-eval',
  models: null,
}

export function LayerStatusGrid() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {layerStatuses.map((s) => (
        <LayerTile key={s.layer} status={s} />
      ))}
    </div>
  )
}

function LayerTile({ status }: { status: LayerStatus }) {
  const navigate = useNavigate()
  const route = layerRoutes[status.layer]
  const isLinked = !!route
  const handleClick = () => {
    if (route) navigate(route)
    else if (status.layer === 'engineering')
      window.open('https://metabase.pwapp.in/dashboard/ask-ai', '_blank', 'noreferrer')
  }
  return (
    <button
      onClick={handleClick}
      className="group flex flex-col gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-card)] p-4 text-left transition-colors hover:bg-[var(--color-bg-card-hover)]"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <StatusDot status={status.status} />
          <LayerTag layer={status.layer} size="xs" />
        </div>
        <span className="text-[10px] tabular text-[var(--color-fg-subtle)]">
          {status.openAlerts} open
        </span>
      </div>
      <div>
        <h4 className="text-sm font-medium text-[var(--color-fg)]">{status.label}</h4>
        <p className="mt-1 text-[11px] leading-relaxed text-[var(--color-fg-muted)]">{status.oneLiner}</p>
      </div>
      <div className="mt-auto flex items-center text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
        <span>{isLinked ? 'open' : 'open in metabase'}</span>
        <ArrowRight className="ml-1 h-3 w-3 transition-transform group-hover:translate-x-0.5" />
      </div>
    </button>
  )
}
