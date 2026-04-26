import {
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts'
import type { OfflineVsProductionRow } from '@/data/mockData'
import { offlineVsProduction } from '@/data/mockData'

const modelColors: Record<string, string> = {
  'gpt-4.1': 'oklch(0.65 0.19 280)',
  'gemini-3-flash-preview': 'oklch(0.72 0.18 145)',
  'gpt-5.2': 'oklch(0.65 0.22 25)',
}

export function OfflineVsProductionScatter({ height = 320 }: { height?: number }) {
  const byModel = groupBy(offlineVsProduction, (r) => r.model)
  return (
    <div>
      <div style={{ width: '100%', height }}>
        <ResponsiveContainer>
          <ScatterChart margin={{ top: 8, right: 16, bottom: 28, left: 8 }}>
            <CartesianGrid stroke="var(--color-border)" strokeDasharray="2 4" />
            <XAxis
              type="number"
              dataKey="goldenAccuracy"
              name="Golden accuracy"
              domain={[70, 100]}
              tickFormatter={(v) => `${v}%`}
              stroke="var(--color-fg-subtle)"
              fontSize={10}
              label={{
                value: 'Golden-data accuracy (offline)',
                position: 'insideBottom',
                offset: -10,
                fill: 'var(--color-fg-subtle)',
                fontSize: 10,
              }}
            />
            <YAxis
              type="number"
              dataKey="productionCsat"
              name="Production CSAT"
              domain={[70, 100]}
              tickFormatter={(v) => `${v}%`}
              stroke="var(--color-fg-subtle)"
              fontSize={10}
              label={{
                value: 'Production CSAT',
                angle: -90,
                position: 'insideLeft',
                fill: 'var(--color-fg-subtle)',
                fontSize: 10,
              }}
            />
            <ZAxis type="number" dataKey="ratings" range={[40, 360]} name="Ratings" />
            <ReferenceLine
              segment={[
                { x: 70, y: 70 },
                { x: 100, y: 100 },
              ]}
              stroke="var(--color-fg-subtle)"
              strokeDasharray="4 4"
              ifOverflow="extendDomain"
            />
            <Tooltip
              cursor={{ stroke: 'var(--color-border-strong)' }}
              content={(props) => <CustomTooltip points={props.payload} />}
            />
            {Object.entries(byModel).map(([model, rows]) => (
              <Scatter key={model} name={model} data={rows} fill={modelColors[model] ?? 'oklch(0.65 0.19 280)'} />
            ))}
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-[var(--color-fg-muted)]">
        {Object.keys(byModel).map((m) => (
          <span key={m} className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ background: modelColors[m] ?? 'oklch(0.65 0.19 280)' }}
            />
            <span className="font-mono">{m}</span>
          </span>
        ))}
        <span className="ml-auto text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
          Diagonal = healthy. Below diagonal = silent fail.
        </span>
      </div>
    </div>
  )
}

type TooltipPoint = { payload?: OfflineVsProductionRow; name?: unknown }

function CustomTooltip({ points }: { points?: readonly TooltipPoint[] }) {
  if (!points || points.length === 0) return null
  const p = points[0].payload
  if (!p) return null
  return (
    <div className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg-card)] p-2 text-[11px] text-[var(--color-fg)]">
      <div className="font-medium">
        <span className="font-mono text-[10px] text-[var(--color-fg-muted)]">{p.model}</span>
      </div>
      <div className="mt-0.5">{p.chapter}</div>
      <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 tabular text-[var(--color-fg-muted)]">
        <span>Golden</span>
        <span className="text-right text-[var(--color-fg)]">{p.goldenAccuracy.toFixed(1)}%</span>
        <span>Prod CSAT</span>
        <span className="text-right text-[var(--color-fg)]">{p.productionCsat.toFixed(1)}%</span>
        <span>Gap</span>
        <span
          className={`text-right ${p.gap >= 15 ? 'text-[var(--color-danger)]' : p.gap >= 5 ? 'text-[var(--color-warning)]' : 'text-[var(--color-success)]'}`}
        >
          {p.gap > 0 ? '+' : ''}
          {p.gap.toFixed(1)}pp
        </span>
        <span>Ratings</span>
        <span className="text-right">{p.ratings.toLocaleString('en-IN')}</span>
      </div>
    </div>
  )
}

function groupBy<T, K extends string>(arr: T[], fn: (t: T) => K): Record<K, T[]> {
  return arr.reduce(
    (acc, x) => {
      const k = fn(x)
      ;(acc[k] ??= []).push(x)
      return acc
    },
    {} as Record<K, T[]>,
  )
}
