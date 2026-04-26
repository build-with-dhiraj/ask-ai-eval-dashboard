import { cn } from '@/lib/utils'
import type { StatusColor } from '@/data/mockData'

const colors: Record<StatusColor, string> = {
  green: 'bg-[var(--color-success)] shadow-[0_0_10px_var(--color-success)]/40',
  yellow: 'bg-[var(--color-warning)] shadow-[0_0_10px_var(--color-warning)]/40',
  red: 'bg-[var(--color-danger)] shadow-[0_0_10px_var(--color-danger)]/40',
}

export function StatusDot({ status, size = 8 }: { status: StatusColor; size?: number }) {
  return (
    <span
      className={cn('inline-block rounded-full', colors[status])}
      style={{ width: size, height: size }}
    />
  )
}
