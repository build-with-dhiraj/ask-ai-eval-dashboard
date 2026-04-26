import { useEffect, useRef, useState } from 'react'
import { Bell } from 'lucide-react'
import { alertRules } from '@/data/mockData'
import { RuleBadgePopover } from './RuleBadgePopover'
import { cn } from '@/lib/utils'

export function RuleBadge({ ruleId, label = 'rule', size = 'sm' }: { ruleId: string; label?: string; size?: 'sm' | 'xs' }) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLSpanElement>(null)
  const rule = alertRules.find((r) => r.id === ruleId)

  useEffect(() => {
    if (!open) return
    const onDocClick = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [open])

  if (!rule) return null

  const tone =
    rule.severity === 'high'
      ? 'text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10 border-[var(--color-danger)]/30'
      : rule.severity === 'med'
        ? 'text-[var(--color-warning)] hover:bg-[var(--color-warning)]/10 border-[var(--color-warning)]/30'
        : 'text-[var(--color-fg-muted)] hover:bg-[var(--color-bg-elevated)] border-[var(--color-border)]'

  return (
    <span ref={wrapRef} className="relative inline-flex">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setOpen((v) => !v)
        }}
        aria-label={`Alert rule for ${rule.metric}`}
        className={cn(
          'inline-flex items-center gap-1 rounded border bg-transparent px-1 py-px font-medium tabular',
          tone,
          size === 'xs' ? 'text-[9px]' : 'text-[10px]',
        )}
      >
        <Bell className={size === 'xs' ? 'h-2.5 w-2.5' : 'h-3 w-3'} />
        <span className="uppercase tracking-wide">{label}</span>
      </button>
      {open && (
        <span className="absolute right-0 top-full z-40 mt-1.5">
          <RuleBadgePopover rule={rule} onClose={() => setOpen(false)} />
        </span>
      )}
    </span>
  )
}
