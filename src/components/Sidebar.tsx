import { NavLink } from 'react-router-dom'
import { Activity, Sparkles, Footprints, Workflow, FileSearch, Gauge, FlaskConical, MessageSquareText, Image, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { cn } from '@/lib/utils'

type NavItem = {
  to: string
  label: string
  icon: typeof Activity
  hint: string
  layer?: 'engineering' | 'quality' | 'behavioural' | 'production-eval' | 'experiments' | 'research'
}

const groups: { id: string; label: string; items: NavItem[] }[] = [
  {
    id: 'overview',
    label: 'Overview',
    items: [{ to: '/', label: 'Pulse', icon: Activity, hint: '10s triage' }],
  },
  {
    id: 'student',
    label: 'Student Journey',
    items: [
      { to: '/behavioural', label: 'Behavioural', icon: Footprints, hint: 'What did students do?', layer: 'behavioural' },
      { to: '/student-voice', label: 'Student Voice', icon: MessageSquareText, hint: 'What did students say?', layer: 'research' },
    ],
  },
  {
    id: 'quality',
    label: 'Quality System',
    items: [
      { to: '/quality', label: 'Quality', icon: Sparkles, hint: 'Was the answer good?', layer: 'quality' },
      { to: '/production-eval', label: 'Production Eval', icon: Workflow, hint: 'Is the loop closing?', layer: 'production-eval' },
      { to: '/context-health', label: 'Context Health', icon: Image, hint: 'Did AI get the needed context?', layer: 'quality' },
    ],
  },
  {
    id: 'experiments',
    label: 'Experiments',
    items: [{ to: '/experiments', label: 'DS Experiments', icon: FlaskConical, hint: 'Ship, hold, rollback?', layer: 'experiments' }],
  },
  {
    id: 'debug',
    label: 'Debug / Ops',
    items: [
      { to: '/engineering', label: 'Cost + Latency', icon: Gauge, hint: 'Is the system healthy?', layer: 'engineering' },
      { to: '/trace', label: 'Trace forensics', icon: FileSearch, hint: 'Debug one bad answer' },
    ],
  },
]

const layerColor: Record<NonNullable<NavItem['layer']>, string> = {
  engineering: 'oklch(0.65 0.22 25)',
  quality: 'oklch(0.72 0.18 145)',
  behavioural: 'oklch(0.78 0.15 78)',
  'production-eval': 'oklch(0.65 0.19 280)',
  experiments: 'oklch(0.70 0.14 35)',
  research: 'oklch(0.68 0.12 315)',
}

export function Sidebar({ isOpen, onToggle }: { isOpen: boolean; onToggle: () => void }) {
  if (!isOpen) {
    return (
      <aside className="flex h-full w-12 flex-shrink-0 flex-col items-center border-r border-[var(--color-border)] bg-[var(--color-bg)] py-3">
        <button
          type="button"
          aria-label="Show side panel"
          aria-pressed={false}
          onClick={onToggle}
          className={cn(
            'inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--color-border)] bg-[var(--color-bg-card)]',
            'text-[var(--color-fg-muted)] transition-colors hover:bg-[var(--color-bg-card-hover)] hover:text-[var(--color-fg)]',
          )}
          title="Show panel"
        >
          <PanelLeftOpen className="h-4 w-4" />
        </button>
      </aside>
    )
  }

  return (
    <aside className="flex h-full w-[260px] flex-shrink-0 flex-col border-r border-[var(--color-border)] bg-[var(--color-bg)]">
      <div className="flex items-center justify-between gap-3 px-5 py-5">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md text-white"
            style={{
              background:
                'linear-gradient(135deg, var(--logo-gradient-from) 0%, var(--logo-gradient-mid) 48%, var(--logo-gradient-to) 100%)',
            }}
          >
            <span className="text-sm font-bold">PW</span>
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-[var(--color-fg)]">Ask AI Evals</div>
            <div className="truncate text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
              Observability · v1.1
            </div>
          </div>
        </div>
        <button
          type="button"
          aria-label="Hide side panel"
          aria-pressed={true}
          onClick={onToggle}
          className={cn(
            'inline-flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md border border-[var(--color-border)] bg-[var(--color-bg-card)]',
            'text-[var(--color-fg-muted)] transition-colors hover:bg-[var(--color-bg-card-hover)] hover:text-[var(--color-fg)]',
          )}
          title="Hide panel"
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-3 px-3 py-2">
        {groups.map((group) => (
          <div key={group.id}>
            <div className="px-3 pb-1 text-[10px] font-medium uppercase tracking-wider text-[var(--color-fg-subtle)]">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon
                const tone = item.layer ? layerColor[item.layer] : undefined
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      cn(
                        'group flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors',
                        isActive
                          ? 'nav-press-item border border-[var(--color-border)] bg-[var(--color-nav-selected)] text-[var(--color-fg)] shadow-[inset_0_1px_0_rgb(255_255_255_/_0.045),inset_0_2px_5px_rgb(0_0_0_/_0.55)]'
                          : 'nav-press-item border border-transparent text-[var(--color-fg-muted)] hover:border-[var(--color-border)] hover:bg-[var(--color-nav-hover)] hover:text-[var(--color-fg)]',
                      )
                    }
                    style={
                      tone
                        ? ({ ['--row-tone' as string]: tone } as React.CSSProperties)
                        : undefined
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon className="h-4 w-4" style={isActive && tone ? { color: tone } : undefined} />
                        <div className="flex flex-col">
                          <span className="font-medium leading-tight">{item.label}</span>
                          <span className="text-[10px] leading-tight text-[var(--color-fg-subtle)]">{item.hint}</span>
                        </div>
                      </>
                    )}
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-[var(--color-border)] px-5 py-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">Environment</div>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--color-success)]" />
              <span className="text-xs font-medium text-[var(--color-fg)]">production</span>
            </div>
          </div>
          <span className="text-[10px] text-[var(--color-fg-subtle)] tabular">95.5% / DR 4.5%</span>
        </div>
      </div>
    </aside>
  )
}
