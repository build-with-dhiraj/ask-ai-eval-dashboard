const USD_TO_INR = 86

export async function fetchLangfuseObservabilitySnapshots(now = new Date()) {
  const toTimestamp = now.toISOString()
  const fromTimestamp30d = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString()
  const fromTimestamp14d = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString()
  const fromTimestamp24h = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()
  const host = (process.env.LANGFUSE_HOST ?? 'https://cloud.langfuse.com').replace(/\/$/, '')

  const client = createLangfuseClient(host)
  const snapshots = {}

  snapshots['01_project'] = await client.get('/api/public/projects')
  snapshots['08_csat_daily'] = await client.metrics({
    view: 'scores-numeric',
    metrics: [
      { measure: 'count', aggregation: 'count' },
      { measure: 'value', aggregation: 'avg' },
    ],
    filters: [{ column: 'name', operator: '=', value: 'csat', type: 'string' }],
    timeDimension: { granularity: 'day' },
    fromTimestamp: fromTimestamp14d,
    toTimestamp,
    orderBy: [{ field: 'time_dimension', direction: 'asc' }],
    config: { row_limit: 30 },
  })
  snapshots['09_csat_value_dist'] = await client.metrics({
    view: 'scores-numeric',
    dimensions: [{ field: 'value' }],
    metrics: [{ measure: 'count', aggregation: 'count' }],
    filters: [{ column: 'name', operator: '=', value: 'csat', type: 'string' }],
    fromTimestamp: fromTimestamp14d,
    toTimestamp,
    orderBy: [{ field: 'count_count', direction: 'desc' }],
    config: { row_limit: 20 },
  })
  snapshots['10_obs_count_by_name'] = await client.metrics({
    view: 'observations',
    dimensions: [{ field: 'name' }],
    metrics: [{ measure: 'count', aggregation: 'count' }],
    fromTimestamp: fromTimestamp14d,
    toTimestamp,
    orderBy: [{ field: 'count_count', direction: 'desc' }],
    config: { row_limit: 50 },
  })
  snapshots['11_latency_percentiles'] = await client.metrics({
    view: 'observations',
    dimensions: [{ field: 'name' }],
    metrics: [
      { measure: 'latency', aggregation: 'p50' },
      { measure: 'latency', aggregation: 'p90' },
      { measure: 'latency', aggregation: 'p95' },
      { measure: 'latency', aggregation: 'p99' },
      { measure: 'count', aggregation: 'count' },
    ],
    fromTimestamp: fromTimestamp14d,
    toTimestamp,
    orderBy: [{ field: 'p50_latency', direction: 'desc' }],
    config: { row_limit: 50 },
  })
  snapshots['12_traces_recent'] = await client.get('/api/public/traces', {
    limit: '25',
    fromTimestamp: fromTimestamp24h,
    orderBy: 'timestamp.desc',
    environment: ['production', 'production-dr'],
  })
  snapshots['13_volume_daily'] = await client.metrics({
    view: 'observations',
    metrics: [{ measure: 'count', aggregation: 'count' }],
    filters: [{ column: 'name', operator: '=', value: 'video_co_pilot_endpoint', type: 'string' }],
    timeDimension: { granularity: 'day' },
    fromTimestamp: fromTimestamp30d,
    toTimestamp,
    orderBy: [{ field: 'time_dimension', direction: 'asc' }],
    config: { row_limit: 60 },
  })
  snapshots['14_latency_daily'] = await client.metrics({
    view: 'observations',
    metrics: [{ measure: 'latency', aggregation: 'p95' }],
    filters: [{ column: 'name', operator: '=', value: 'video_co_pilot', type: 'string' }],
    timeDimension: { granularity: 'day' },
    fromTimestamp: fromTimestamp30d,
    toTimestamp,
    orderBy: [{ field: 'time_dimension', direction: 'asc' }],
    config: { row_limit: 60 },
  })
  snapshots['15_cost_daily'] = await client.metrics({
    view: 'observations',
    metrics: [
      { measure: 'totalCost', aggregation: 'sum' },
      { measure: 'count', aggregation: 'count' },
    ],
    filters: [{ column: 'name', operator: '=', value: 'video_co_pilot', type: 'string' }],
    timeDimension: { granularity: 'day' },
    fromTimestamp: fromTimestamp30d,
    toTimestamp,
    orderBy: [{ field: 'time_dimension', direction: 'asc' }],
    config: { row_limit: 60 },
  })
  snapshots['16_model_mix'] = await client.metrics({
    view: 'observations',
    dimensions: [{ field: 'providedModelName' }],
    metrics: [
      { measure: 'count', aggregation: 'count' },
      { measure: 'latency', aggregation: 'p95' },
      { measure: 'totalCost', aggregation: 'sum' },
    ],
    filters: [{ column: 'type', operator: '=', value: 'GENERATION', type: 'string' }],
    fromTimestamp: fromTimestamp14d,
    toTimestamp,
    orderBy: [{ field: 'count_count', direction: 'desc' }],
    config: { row_limit: 20 },
  })
  snapshots['21_csat_by_environment'] = await client.metrics({
    view: 'scores-numeric',
    dimensions: [{ field: 'environment' }],
    metrics: [
      { measure: 'count', aggregation: 'count' },
      { measure: 'value', aggregation: 'avg' },
    ],
    filters: [{ column: 'name', operator: '=', value: 'csat', type: 'string' }],
    fromTimestamp: fromTimestamp14d,
    toTimestamp,
    orderBy: [{ field: 'count_count', direction: 'desc' }],
    config: { row_limit: 20 },
  })
  snapshots['22_tokens_daily'] = await client.metrics({
    view: 'observations',
    metrics: [
      { measure: 'inputTokens', aggregation: 'sum' },
      { measure: 'outputTokens', aggregation: 'sum' },
      { measure: 'totalTokens', aggregation: 'sum' },
      { measure: 'count', aggregation: 'count' },
    ],
    filters: [{ column: 'type', operator: '=', value: 'GENERATION', type: 'string' }],
    timeDimension: { granularity: 'day' },
    fromTimestamp: fromTimestamp14d,
    toTimestamp,
    orderBy: [{ field: 'time_dimension', direction: 'asc' }],
    config: { row_limit: 30 },
  })

  snapshots['00_meta'] = {
    fetchedAt: toTimestamp,
    fromTimestamp14d,
    fromTimestamp30d,
    fromTimestamp24h,
    project: projectNameFrom(snapshots['01_project']) ?? 'video-co-pilot',
    langfuseHost: host,
    mode: 'observability',
  }

  return { fetchedAt: toTimestamp, snapshots }
}

export function deriveLangfuseMetricCards(snapshots) {
  const meta = snapshots['00_meta'] ?? {}
  const fetchedAt = meta.fetchedAt ?? new Date().toISOString()
  const volumeDaily = unwrap(snapshots['13_volume_daily'])
  const csatValueDist = unwrap(snapshots['09_csat_value_dist'])
  const latencyDaily = unwrap(snapshots['14_latency_daily'])
  const modelMix = unwrap(snapshots['16_model_mix'])
  const volume = dailyVolumeKpi(volumeDaily)
  const csat = csatKpi(csatValueDist)
  const latency = latencyKpi(latencyDaily)
  const cost = costKpi(modelMix)

  return [volume, csat, latency, cost].map((kpi) => ({
    id: kpi.id,
    question: kpi.question,
    label: kpi.label,
    value: kpi.value,
    numeric_value: kpi.numericValue,
    unit: kpi.unit ?? null,
    trend: kpi.trend,
    status: kpi.status,
    target: kpi.target ?? null,
    hint: kpi.hint ?? null,
    layer: kpi.layer,
    source: 'langfuse-cron',
    fetched_at: fetchedAt,
  }))
}

function createLangfuseClient(host) {
  const publicKey = process.env.LANGFUSE_PUBLIC_KEY
  const secretKey = process.env.LANGFUSE_SECRET_KEY
  if (!publicKey || !secretKey) {
    throw new Error('LANGFUSE_PUBLIC_KEY and LANGFUSE_SECRET_KEY are required.')
  }
  const authorization = `Basic ${Buffer.from(`${publicKey}:${secretKey}`).toString('base64')}`

  return {
    get: (path, params) => requestJson(host, path, { authorization, params }),
    metrics: (query) => requestJson(host, '/api/public/v2/metrics', {
      authorization,
      params: { query: JSON.stringify(query) },
    }),
  }
}

async function requestJson(host, path, { authorization, params = {} }) {
  const url = new URL(path, host)
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) {
      for (const item of value) url.searchParams.append(key, item)
    } else if (value !== undefined && value !== null) {
      url.searchParams.set(key, value)
    }
  }
  const response = await fetch(url, {
    method: 'GET',
    headers: { accept: 'application/json', authorization },
  })
  const text = await response.text()
  const payload = text ? safeJson(text) : null
  if (!response.ok) {
    throw new Error(`Langfuse ${response.status} ${url.pathname}: ${typeof payload === 'object' ? JSON.stringify(payload).slice(0, 500) : text.slice(0, 500)}`)
  }
  return payload
}

function safeJson(text) {
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

function unwrap(payload) {
  return payload?.body?.data ?? payload?.data ?? []
}

function num(value) {
  if (value === null || value === undefined) return 0
  if (typeof value === 'number') return value
  return Number(value) || 0
}

function fmtCount(value) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`
  return String(value)
}

function dailyVolumeKpi(rows) {
  const series = rows.map((row) => num(row.count_count))
  const total = series.reduce((sum, value) => sum + value, 0)
  const recent7 = series.slice(-7).reduce((sum, value) => sum + value, 0)
  const previous7 = series.slice(-14, -7).reduce((sum, value) => sum + value, 0)
  const delta = previous7 > 0 ? ((recent7 - previous7) / previous7) * 100 : 0
  return {
    id: 'queries',
    question: 'How much is Ask AI being used?',
    label: 'Queries (30d)',
    value: fmtCount(total),
    numericValue: total,
    unit: null,
    trend: delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat',
    status: 'green',
    target: null,
    hint: `${fmtCount(recent7)} last 7d · ${fmtCount(previous7)} prior 7d`,
    layer: 'engineering',
  }
}

function csatKpi(rows) {
  let up = 0
  let down = 0
  for (const row of rows) {
    const value = num(row.value)
    const count = num(row.count_count)
    if (value === 6) up += count
    if (value === 0) down += count
  }
  const rated = up + down
  const pct = rated > 0 ? (100 * up) / rated : 0
  return {
    id: 'csat',
    question: 'Are students satisfied?',
    label: 'Overall CSAT (Langfuse)',
    value: rated > 0 ? `${pct.toFixed(2)}%` : '—',
    numericValue: pct,
    unit: '%',
    trend: 'flat',
    status: pct >= 90 ? 'green' : pct >= 85 ? 'yellow' : 'red',
    target: '≥ 93%',
    hint: `${fmtCount(rated)} thumbs-up + thumbs-down (last 14d)`,
    layer: 'quality',
  }
}

function latencyKpi(rows) {
  const series = rows.map((row) => num(row.p95_latency) / 1000)
  const recent = series.slice(-7)
  const recentAvg = recent.length ? recent.reduce((sum, value) => sum + value, 0) / recent.length : 0
  return {
    id: 'latency',
    question: 'Is latency hurting experience?',
    label: 'Latency p95 (Langfuse)',
    value: `${recentAvg.toFixed(2)}s`,
    numericValue: recentAvg,
    unit: 's',
    trend: 'flat',
    status: recentAvg <= 8 ? 'green' : recentAvg <= 12 ? 'yellow' : 'red',
    target: '≤ 8.0s',
    hint: `Span: video_co_pilot — overall pipeline. ${recent.length}d avg.`,
    layer: 'engineering',
  }
}

function costKpi(rows) {
  const totalCost = rows.reduce((sum, row) => sum + num(row.sum_totalCost), 0)
  const totalCount = rows.reduce((sum, row) => sum + num(row.count_count), 0)
  const inr = totalCount > 0 ? (totalCost / totalCount) * USD_TO_INR : 0
  return {
    id: 'cost',
    question: 'Are we scaling efficiently?',
    label: 'LLM cost / call (Langfuse)',
    value: inr > 0 ? `₹${inr.toFixed(2)}` : '—',
    numericValue: inr,
    unit: '₹',
    trend: 'flat',
    status: inr === 0 ? 'yellow' : inr <= 1.4 ? 'green' : inr <= 2.0 ? 'yellow' : 'red',
    target: '≤ ₹1.40',
    hint: inr === 0 ? 'Cost ingestion appears off. Enable Langfuse cost calculation.' : `Last 14d, ${fmtCount(totalCount)} generations, $${totalCost.toFixed(2)} total.`,
    layer: 'engineering',
  }
}

function projectNameFrom(projectPayload) {
  const rows = unwrap(projectPayload)
  return rows[0]?.name
}
