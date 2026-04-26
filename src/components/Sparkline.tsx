type SparklineProps = {
  data: number[]
  color?: string
  height?: number
  width?: number
}

export function Sparkline({ data, color = 'oklch(0.65 0.19 280)', height = 32 }: SparklineProps) {
  const width = 120
  const min = Math.min(...data)
  const max = Math.max(...data)
  const span = max - min || 1
  const points = data.map((value, index) => {
    const x = data.length <= 1 ? 0 : (index / (data.length - 1)) * width
    const y = height - ((value - min) / span) * (height - 4) - 2
    return [x, y] as const
  })
  const line = points.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ')
  const area = `0,${height} ${line} ${width},${height}`

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} role="img" aria-label="Trend sparkline">
      <polygon points={area} fill={color} opacity={0.12} />
      <polyline points={line} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}
