import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { DailyPoint } from '@/data/mockData'

type SeriesDef = {
  key: keyof DailyPoint
  label: string
  color: string
  dashed?: boolean
}

type TrendChartProps = {
  data: DailyPoint[]
  series: SeriesDef[]
  yFormatter?: (v: number) => string
  height?: number
  yDomain?: [number | 'auto', number | 'auto']
}

export function TrendChart({ data, series, yFormatter, height = 240, yDomain }: TrendChartProps) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
          <defs>
            {series.map((s) => (
              <linearGradient key={s.key as string} id={`g-${s.key as string}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity={0.25} />
                <stop offset="100%" stopColor={s.color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid stroke="var(--color-border)" strokeDasharray="2 4" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={(v: string) => v.slice(5)}
            stroke="var(--color-fg-subtle)"
            fontSize={10}
            tickLine={false}
            axisLine={{ stroke: 'var(--color-border)' }}
          />
          <YAxis
            stroke="var(--color-fg-subtle)"
            fontSize={10}
            tickLine={false}
            axisLine={false}
            tickFormatter={yFormatter}
            domain={yDomain ?? ['auto', 'auto']}
            width={48}
          />
          <Tooltip
            contentStyle={{
              background: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: 8,
              fontSize: 12,
              color: 'var(--color-fg)',
            }}
            labelStyle={{ color: 'var(--color-fg-muted)' }}
            cursor={{ stroke: 'var(--color-border-strong)', strokeWidth: 1 }}
          />
          {series.map((s) => (
            <Area
              key={s.key as string}
              type="monotone"
              dataKey={s.key as string}
              name={s.label}
              stroke={s.color}
              strokeWidth={1.75}
              strokeDasharray={s.dashed ? '4 4' : undefined}
              fill={`url(#g-${s.key as string})`}
              connectNulls
              isAnimationActive={false}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
