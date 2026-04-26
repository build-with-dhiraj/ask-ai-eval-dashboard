import type { Layer } from '@/data/mockData'
import { cn } from '@/lib/utils'

const layerMeta: Record<Layer, { label: string; tone: string; bg: string; border: string; text: string }> = {
  engineering: {
    label: 'Engineering',
    tone: 'oklch(0.65 0.22 25)',
    bg: 'bg-[oklch(0.65_0.22_25_/_0.10)]',
    border: 'border-[oklch(0.65_0.22_25_/_0.30)]',
    text: 'text-[oklch(0.78_0.18_25)]',
  },
  behavioural: {
    label: 'Behavioural',
    tone: 'oklch(0.78 0.15 78)',
    bg: 'bg-[oklch(0.78_0.15_78_/_0.10)]',
    border: 'border-[oklch(0.78_0.15_78_/_0.30)]',
    text: 'text-[oklch(0.85_0.13_78)]',
  },
  quality: {
    label: 'Quality',
    tone: 'oklch(0.72 0.18 145)',
    bg: 'bg-[oklch(0.72_0.18_145_/_0.10)]',
    border: 'border-[oklch(0.72_0.18_145_/_0.30)]',
    text: 'text-[oklch(0.80_0.16_145)]',
  },
  'production-eval': {
    label: 'Production Eval',
    tone: 'oklch(0.65 0.19 280)',
    bg: 'bg-[oklch(0.65_0.19_280_/_0.10)]',
    border: 'border-[oklch(0.65_0.19_280_/_0.30)]',
    text: 'text-[oklch(0.78_0.17_280)]',
  },
  models: {
    label: 'Models',
    tone: 'oklch(0.72 0.07 230)',
    bg: 'bg-[oklch(0.72_0.07_230_/_0.10)]',
    border: 'border-[oklch(0.72_0.07_230_/_0.30)]',
    text: 'text-[oklch(0.80_0.06_230)]',
  },
  experiments: {
    label: 'Experiments',
    tone: 'oklch(0.70 0.14 35)',
    bg: 'bg-[oklch(0.70_0.14_35_/_0.10)]',
    border: 'border-[oklch(0.70_0.14_35_/_0.30)]',
    text: 'text-[oklch(0.82_0.12_35)]',
  },
  research: {
    label: 'Student Voice',
    tone: 'oklch(0.68 0.12 315)',
    bg: 'bg-[oklch(0.68_0.12_315_/_0.10)]',
    border: 'border-[oklch(0.68_0.12_315_/_0.30)]',
    text: 'text-[oklch(0.82_0.10_315)]',
  },
}

export function LayerTag({ layer, size = 'sm' }: { layer: Layer; size?: 'sm' | 'xs' }) {
  const m = layerMeta[layer]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded border font-medium uppercase tracking-wide',
        m.bg,
        m.border,
        m.text,
        size === 'xs' ? 'px-1 py-px text-[9px]' : 'px-1.5 py-0.5 text-[10px]',
      )}
    >
      {m.label}
    </span>
  )
}
