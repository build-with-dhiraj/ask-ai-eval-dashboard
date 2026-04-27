import { Calendar, ChevronDown, PanelLeftClose, PanelLeftOpen, RefreshCcw } from 'lucide-react'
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

type FilterKind = 'date' | 'surface' | 'model'

const filterOptions: Record<FilterKind, string[]> = {
  date: ['Last 7 days', 'Last 14 days', 'Last 30 days'],
  surface: ['All surfaces', 'LECTURE', 'OTT', 'Pi Lens', 'Khazana'],
  model: ['All models', 'GPT-4.1', 'Gemini 3 Flash', 'GPT-5.2'],
}

export function Topbar({
  isSidePanelOpen,
  onToggleSidePanel,
}: {
  isSidePanelOpen: boolean
  onToggleSidePanel: () => void
}) {
  const { pathname } = useLocation()
  const title = breadcrumbMap[pathname] ?? 'Ask AI Evals'
  const [openFilter, setOpenFilter] = useState<FilterKind | null>(null)
  const [filters, setFilters] = useState<Record<FilterKind, string>>({
    date: filterOptions.date[0],
    surface: filterOptions.surface[0],
    model: filterOptions.model[0],
  })
  const [liveClicked, setLiveClicked] = useState(false)

  const selectFilter = (kind: FilterKind, value: string) => {
    setFilters((current) => ({ ...current, [kind]: value }))
    setOpenFilter(null)
  }

  return (
    <header className="relative flex h-14 items-center justify-between gap-4 border-b border-[var(--color-border)] bg-[var(--color-bg)] px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={isSidePanelOpen ? 'Hide side panel' : 'Show side panel'}
          aria-pressed={isSidePanelOpen}
          onClick={onToggleSidePanel}
          className={cn(
            'inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-card)] px-2.5',
            'text-xs font-medium text-[var(--color-fg-muted)] transition-colors hover:text-[var(--color-fg)]',
          )}
        >
          {isSidePanelOpen ? <PanelLeftClose className="h-3.5 w-3.5" /> : <PanelLeftOpen className="h-3.5 w-3.5" />}
          <span>{isSidePanelOpen ? 'Hide panel' : 'Show panel'}</span>
        </button>
        <span className="text-xs uppercase tracking-wider text-[var(--color-fg-subtle)]">Ask AI</span>
        <span className="text-[var(--color-accent-electric)]">/</span>
        <h1 className="text-sm font-medium text-[var(--color-fg)]">{title}</h1>
      </div>

      <div className="flex items-center gap-2">
        <Pill
          icon={<Calendar className="h-3.5 w-3.5" />}
          text={filters.date}
          trailing={<ChevronDown className="h-3 w-3" />}
          expanded={openFilter === 'date'}
          onClick={() => setOpenFilter((v) => (v === 'date' ? null : 'date'))}
        />
        <Pill
          text={filters.surface}
          trailing={<ChevronDown className="h-3 w-3" />}
          expanded={openFilter === 'surface'}
          onClick={() => setOpenFilter((v) => (v === 'surface' ? null : 'surface'))}
        />
        <Pill
          text={filters.model}
          trailing={<ChevronDown className="h-3 w-3" />}
          expanded={openFilter === 'model'}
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
            {filterOptions[openFilter].map((option) => {
              const selected = filters[openFilter] === option
              return (
              <button
                key={option}
                type="button"
                aria-pressed={selected}
                onClick={() => selectFilter(openFilter, option)}
                className={cn(
                  'rounded border px-3 py-2 text-left text-xs transition-colors hover:bg-[var(--color-bg-card-hover)] hover:text-[var(--color-fg)]',
                  selected
                    ? 'border-[var(--color-border-strong)] bg-[var(--color-bg-card-hover)] text-[var(--color-fg)]'
                    : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-fg-muted)]',
                )}
              >
                {option}
              </button>
              )
            })}
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-[var(--color-fg-subtle)]">
            Selection updates the dashboard shell now; data binding lands when live query params are wired.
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
  expanded,
  onClick,
}: {
  icon?: React.ReactNode
  text: string
  trailing?: React.ReactNode
  expanded?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-expanded={expanded}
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
