import { LayerTag } from './LayerTag'
import type { Layer } from '@/data/mockData'

export function PageHeader({
  title,
  sub,
  layer,
}: {
  title: string
  sub: string
  layer?: Layer
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--color-fg)]">{title}</h2>
        {layer && <LayerTag layer={layer} />}
      </div>
      <p className="max-w-3xl text-sm text-[var(--color-fg-muted)]">{sub}</p>
    </div>
  )
}
