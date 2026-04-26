import { Calendar, ChevronDown, RefreshCcw } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'

const breadcrumbMap: Record<string, string> = {
  '/': 'Pulse',
  '/quality': 'Quality',
  '/behavioural': 'Behavioural',
  '/production-eval': 'Production Eval',
  '/trace': 'Trace forensics',
}

export function Topbar() {
  const { pathname } = useLocation()
  const title = breadcrumbMap[pathname] ?? 'Ask AI Evals'

  return (
    <header className="flex h-14 items-center justify-between gap-4 border-b border-[var(--color-border)] bg-[var(--color-bg)] px-6">
      <div className="flex items-center gap-3">
        <span className="text-xs uppercase tracking-wider text-[var(--color-fg-subtle)]">Ask AI</span>
        <span className="text-[var(--color-fg-subtle)]">/</span>
        <h1 className="text-sm font-medium text-[var(--color-fg)]">{title}</h1>
      </div>

      <div className="flex items-center gap-2">
        <Pill icon={<Calendar className="h-3.5 w-3.5" />} text="Last 7 days" trailing={<ChevronDown className="h-3 w-3" />} />
        <Pill text="All surfaces" trailing={<ChevronDown className="h-3 w-3" />} />
        <Pill text="All models" trailing={<ChevronDown className="h-3 w-3" />} />
        <button
          className={cn(
            'inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-card)] px-2.5',
            'text-xs text-[var(--color-fg-muted)] hover:text-[var(--color-fg)] transition-colors',
          )}
        >
          <RefreshCcw className="h-3 w-3" />
          <span className="tabular">Live</span>
        </button>
      </div>
    </header>
  )
}

function Pill({ icon, text, trailing }: { icon?: React.ReactNode; text: string; trailing?: React.ReactNode }) {
  return (
    <button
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
