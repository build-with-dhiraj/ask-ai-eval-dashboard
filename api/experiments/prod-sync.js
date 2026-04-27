import { getBrokerConfig, json, maybePersistExperimentSync, unleashRequest } from './_experiment-shared.js'

const ASK_AI_FEATURE_PATTERN = /(ask[-_ ]?ai|chakra|video[-_ ]?copilot|llm|prompt)/i

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' })

  const config = getBrokerConfig()
  const baseUrl = config.unleashProdApiUrl.replace(/\/$/, '')
  const projectId = config.unleashProjectId
  const requestUrl = new URL(req.url, 'http://local')
  const persist = requestUrl.searchParams.get('persist') === '1'
  const search = requestUrl.searchParams.get('q') ?? ''
  const endpoint = `${baseUrl}/api/admin/projects/${encodeURIComponent(projectId)}/features`

  if (!config.unleashProdToken) {
    return json(res, 200, {
      ok: false,
      mode: 'prod-read-only',
      missingConfig: ['UNLEASH_PROD_API_TOKEN'],
      features: fallbackProdFeatures(),
      note: 'Showing seeded fallback because production Unleash token is not configured.',
    })
  }

  try {
    const payload = await unleashRequest(endpoint, config.unleashProdToken, { method: 'GET' })
    const rawFeatures = Array.isArray(payload?.features) ? payload.features : Array.isArray(payload) ? payload : []
    const listedFeatures = rawFeatures
      .filter((feature) => {
        const name = String(feature.name ?? '')
        if (search) return name.toLowerCase().includes(search.toLowerCase())
        return ASK_AI_FEATURE_PATTERN.test(name)
      })
      .slice(0, 25)

    const features = []
    for (const feature of listedFeatures) {
      try {
        const detail = await unleashRequest(
          `${baseUrl}/api/admin/projects/${encodeURIComponent(projectId)}/features/${encodeURIComponent(feature.name)}?variantEnvironments=true`,
          config.unleashProdToken,
          { method: 'GET' },
        )
        features.push(normalizeProdFeature(detail, baseUrl, projectId))
      } catch {
        features.push(normalizeProdFeature(feature, baseUrl, projectId))
      }
    }

    if (persist) await persistProdFeatures(features)

    return json(res, 200, {
      ok: true,
      mode: 'prod-read-only',
      endpoint,
      features,
      rawCount: rawFeatures.length,
    })
  } catch (error) {
    await maybePersistExperimentSync('unleash-prod-sync', 'error', error.message ?? String(error))
    return json(res, 502, {
      ok: false,
      mode: 'prod-read-only',
      error: error.message ?? String(error),
      features: fallbackProdFeatures(),
    })
  }
}

function normalizeProdFeature(feature, baseUrl, projectId) {
  const variants = collectVariants(feature)
  return {
    id: `prod:${feature.name}`,
    environment: 'prod',
    name: feature.name,
    description: feature.description ?? '',
    type: feature.type ?? 'experiment',
    stale: Boolean(feature.stale),
    archived: Boolean(feature.archived),
    createdAt: feature.createdAt ?? null,
    impressionData: Boolean(feature.impressionData),
    variants,
    link: `${baseUrl}/projects/${projectId}/features/${feature.name}`,
    raw: feature,
  }
}

function collectVariants(feature) {
  for (const env of feature.environments ?? []) {
    if (env.name === 'production' && Array.isArray(env.variants) && env.variants.length > 0) {
      return env.variants.map((variant) => ({ ...variant, environment: env.name }))
    }
  }
  return Array.isArray(feature.variants) ? feature.variants : []
}

async function persistProdFeatures(features) {
  const supabase = await maybePersistExperimentSync('unleash-prod-sync', 'started', 'Persisting prod Unleash read-only features.')
  if (!supabase) return
  const now = new Date().toISOString()
  const rows = features.map((feature) => ({
    id: feature.id,
    environment: 'prod',
    name: feature.name,
    experiment_type: 'UNKNOWN',
    product_type: 'UNKNOWN',
    status: feature.archived ? 'archived' : feature.stale ? 'stale' : 'active',
    source: 'unleash-prod',
    unleash_feature_name: feature.name,
    unleash_experiment_name: feature.name,
    unleash_link: feature.link,
    tags: {},
    payload: feature.raw,
    updated_at: now,
  }))

  if (rows.length > 0) {
    await supabase.from('experiment_configs').upsert(rows, { onConflict: 'id' })
  }
  await maybePersistExperimentSync('unleash-prod-sync', 'success', `Synced ${rows.length} prod Unleash features.`, { rows: rows.length })
}

function fallbackProdFeatures() {
  return [
    {
      id: 'prod:ask-ai-model-testing',
      environment: 'prod',
      name: 'ask-ai-model-testing',
      description: 'Example Ask AI model/prompt experiment. Configure UNLEASH_PROD_API_TOKEN for live read-only sync.',
      type: 'experiment',
      stale: false,
      archived: false,
      createdAt: null,
      impressionData: true,
      variants: [
        { name: 'control', weight: 500, payload: { type: 'string', value: 'control' } },
        { name: 'target', weight: 500, payload: { type: 'string', value: 'target' } },
      ],
      link: 'https://unleash-prod.penpencil.co/projects/default/features/ask-ai-model-testing',
      raw: {},
    },
  ]
}
