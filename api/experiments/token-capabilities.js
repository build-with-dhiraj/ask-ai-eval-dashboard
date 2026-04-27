import { getBrokerConfig, json, unleashRequest } from './_experiment-shared.js'

export default async function handler(req, res) {
  if (req.method !== 'GET') return json(res, 405, { error: 'Method not allowed' })

  const config = getBrokerConfig()
  const stageBase = config.unleashStageApiUrl.replace(/\/$/, '')
  const prodBase = config.unleashProdApiUrl.replace(/\/$/, '')
  const projectId = encodeURIComponent(config.unleashProjectId)
  const stageFeature = new URL(req.url, 'http://local').searchParams.get('stageFeature') ?? 'test-1234'
  const prodFeature = new URL(req.url, 'http://local').searchParams.get('prodFeature') ?? 'ask-ai-ui-revamp'

  const checks = []

  checks.push(await checkUnleashRead({
    id: 'stage-read',
    token: config.unleashStageToken,
    url: `${stageBase}/api/admin/projects/${projectId}/features/${encodeURIComponent(stageFeature)}?variantEnvironments=true`,
  }))
  checks.push({
    id: 'stage-write',
    ok: Boolean(config.unleashStageToken),
    status: config.unleashStageToken ? 'not-probed' : 'missing-token',
    note: 'Write capability is verified by the approved staging E2E create flow to avoid accidental mutations during token checks.',
  })
  checks.push(await checkUnleashRead({
    id: 'prod-read',
    token: config.unleashProdToken,
    url: `${prodBase}/api/admin/projects/${projectId}/features/${encodeURIComponent(prodFeature)}?variantEnvironments=true`,
  }))
  checks.push({
    id: 'prod-write',
    ok: true,
    status: 'not-attempted',
    note: 'Production writes are intentionally not attempted by this app.',
  })

  return json(res, 200, {
    ok: checks.every((check) => check.ok || check.status === 'not-probed' || check.status === 'not-attempted'),
    checks,
  })
}

async function checkUnleashRead({ id, token, url }) {
  if (!token) return { id, ok: false, status: 'missing-token', url }
  try {
    await unleashRequest(url, token, { method: 'GET' })
    return { id, ok: true, status: 'ok', url }
  } catch (error) {
    return {
      id,
      ok: false,
      status: 'failed',
      url,
      error: error.message ?? String(error),
    }
  }
}
