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
  const width = 900
  const pad = { top: 12, right: 16, bottom: 28, left: 48 }
  const chartW = width - pad.left - pad.right
  const chartH = height - pad.top - pad.bottom
  const allValues = series.flatMap((s) =>
    data
      .map((d) => d[s.key])
      .filter((v): v is number => typeof v === 'number' && Number.isFinite(v)),
  )
  const autoMin = allValues.length ? Math.min(...allValues) : 0
  const autoMax = allValues.length ? Math.max(...allValues) : 1
  const min = yDomain?.[0] === 'auto' || yDomain?.[0] === undefined ? autoMin : yDomain[0]
  const max = yDomain?.[1] === 'auto' || yDomain?.[1] === undefined ? autoMax : yDomain[1]
  const span = Number(max) - Number(min) || 1
  const xFor = (index: number) => pad.left + (data.length <= 1 ? 0 : (index / (data.length - 1)) * chartW)
  const yFor = (value: number) => pad.top + chartH - ((value - Number(min)) / span) * chartH
  const ticks = [Number(min), Number(min) + span / 2, Number(max)]

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} role="img" aria-label="Trend chart">
      {ticks.map((tick) => {
        const y = yFor(tick)
        return (
          <g key={tick}>
            <line x1={pad.left} x2={width - pad.right} y1={y} y2={y} stroke="var(--color-border)" strokeDasharray="2 4" />
            <text x={8} y={y + 3} fill="var(--color-fg-subtle)" fontSize="10">
              {yFormatter ? yFormatter(tick) : tick.toFixed(1)}
            </text>
          </g>
        )
      })}
      {data.filter((_, i) => i % Math.max(1, Math.floor(data.length / 8)) === 0).map((point, index) => {
        const sourceIndex = data.indexOf(point)
        return (
          <text key={`${point.date}-${index}`} x={xFor(sourceIndex)} y={height - 8} textAnchor="middle" fill="var(--color-fg-subtle)" fontSize="10">
            {point.date.slice(5)}
          </text>
        )
      })}
      {series.map((s) => {
        const points = data
          .map((d, index) => ({ value: d[s.key], index }))
          .filter((d): d is { value: number; index: number } => typeof d.value === 'number' && Number.isFinite(d.value))
          .map(({ value, index }) => `${xFor(index).toFixed(2)},${yFor(value).toFixed(2)}`)
        if (points.length === 0) return null
        const line = points.join(' ')
        const area = `${pad.left},${height - pad.bottom} ${line} ${width - pad.right},${height - pad.bottom}`
        return (
          <g key={s.key as string}>
            <polygon points={area} fill={s.color} opacity={s.dashed ? 0.04 : 0.10} />
            <polyline
              points={line}
              fill="none"
              stroke={s.color}
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={s.dashed ? '4 5' : undefined}
            />
          </g>
        )
      })}
    </svg>
  )
}
