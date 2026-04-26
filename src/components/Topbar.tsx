import { Calendar, ChevronDown, RefreshCcw } from 'lucide-react'
import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'

const breadcrumbMap: Record<string, string> = {
  '/': 'Pulse',
  '/quality': 'Quality',
  '/behavioural': 'Behavioural',
  '/production-eval': 'Production Eval',
  '/experiments': 'Experiments',
  '/student-voice': 'Student Voice',
  '/context-health': 'Context Health',
  '/trace': 'Trace forensics',
}

export function Topbar() {
  const { pathname } = useLocation()
  const title = breadcrumbMap[pathname] ?? 'Ask AI Evals'
  const [openFilter, setOpenFilter] = useState<'date' | 'surface' | 'model' | null>(null)
  const [liveClicked, setLiveClicked] = useState(false)

  return (
    <header className="relative flex h-14 items-center justify-between gap-4 border-b border-[var(--color-border)] bg-[var(--color-bg)] px-6">
      <div className="flex items-center gap-3">
        <span className="text-xs uppercase tracking-wider text-[var(--color-fg-subtle)]">Ask AI</span>
        <span className="text-[var(--color-accent-electric)]">/</span>
        <h1 className="text-sm font-medium text-[var(--color-fg)]">{title}</h1>
      </div>

      <div className="flex items-center gap-2">
        <Pill
          icon={<Calendar className="h-3.5 w-3.5" />}
          text="Last 7 days"
          trailing={<ChevronDown className="h-3 w-3" />}
          onClick={() => setOpenFilter((v) => (v === 'date' ? null : 'date'))}
        />
        <Pill
          text="All surfaces"
          trailing={<ChevronDown className="h-3 w-3" />}
          onClick={() => setOpenFilter((v) => (v === 'surface' ? null : 'surface'))}
        />
        <Pill
          text="All models"
          trailing={<ChevronDown className="h-3 w-3" />}
          onClick={() => setOpenFilter((v) => (v === 'model' ? null : 'model'))}
        />
        <button
          type="button"
          onClick={() => {
            setLiveClicked(true)
            window.setTimeout(() => setLiveClicked(false), 2400)
          }}
          className={cn(
            'inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-card)] px-2.5',
            'text-xs text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] transition-colors',
          )}
        >
          <RefreshCcw className="h-3 w-3" />
          <span className="tabular">{liveClicked ? 'Snapshot fresh' : 'Live'}</span>
        </button>
      </div>
      {openFilter && (
        <div className="absolute right-28 top-12 z-50 w-72 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3 shadow-xl">
          <div className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
            {openFilter === 'date' ? 'Date window' : openFilter === 'surface' ? 'Surface filter' : 'Model filter'}
          </div>
          <div className="mt-2 grid gap-1.5">
            {(openFilter === 'date'
              ? ['Last 7 days', 'Last 14 days', 'Last 30 days']
              : openFilter === 'surface'
                ? ['All surfaces', 'LECTURE', 'OTT', 'Pi Lens', 'Khazana']
                : ['All models', 'GPT-4.1', 'Gemini 3 Flash', 'GPT-5.2']
            ).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setOpenFilter(null)}
                className="rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-left text-xs text-[var(--color-fg-muted)] transition-colors hover:bg-[var(--color-bg-card-hover)] hover:text-[var(--color-fg)]"
              >
                {option}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-[var(--color-fg-subtle)]">
            Filter UI is interactive in v1; data binding lands when the dashboard gets live query params.
          </p>
        </div>
      )}
    </header>
  )
}

function Pill({
  icon,
  text,
  trailing,
  onClick,
}: {
  icon?: React.ReactNode
  text: string
  trailing?: React.ReactNode
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-card)] px-2.5',
        'text-xs text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] transition-colors',
      )}
    >
      {icon}
      <span>{text}</span>
      {trailing}
    </button>
  )
}
