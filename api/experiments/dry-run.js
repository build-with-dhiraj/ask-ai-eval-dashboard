import { buildUnleashPreview, getBrokerConfig, json, readJsonBody, validateExperiment } from './_experiment-shared.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' })

  try {
    const body = await readJsonBody(req)
    const config = getBrokerConfig()
    const validation = validateExperiment(body)
    const unleash = buildUnleashPreview(body, config)
    const missingConfig = []

    if (!config.adminStageToken) missingConfig.push('ADMIN_STAGE_API_TOKEN')
    if (!config.unleashStageToken) missingConfig.push('UNLEASH_STAGE_API_TOKEN or UNLEASH_API_TOKEN')

    return json(res, 200, {
      ok: validation.errors.length === 0,
      mode: 'dry-run',
      errors: validation.errors,
      warnings: validation.warnings,
      missingConfig,
      adminPayload: validation.adminPayload,
      dsContract: validation.dsContract,
      unleash,
    })
  } catch (error) {
    return json(res, 400, { error: error.message ?? String(error) })
  }
}
