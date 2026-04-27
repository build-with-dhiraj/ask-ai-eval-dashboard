import {
  adminStageRequest,
  buildUnleashPreview,
  getBrokerConfig,
  json,
  maybePersistExperimentSync,
  readJsonBody,
  requireBrokerSecret,
  unleashRequest,
  validateExperiment,
} from './_experiment-shared.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' })

  const auth = requireBrokerSecret(req)
  if (!auth.ok) return json(res, auth.status, { error: auth.message })

  const config = getBrokerConfig()
  await maybePersistExperimentSync('experiment-create-stage', 'started', 'Staging experiment create started.')

  try {
    const body = await readJsonBody(req)
    const validation = validateExperiment(body)
    const unleash = buildUnleashPreview(body, config)

    if (validation.errors.length > 0) {
      await maybePersistExperimentSync('experiment-create-stage', 'skipped', 'Validation failed.', { errors: validation.errors })
      return json(res, 400, { ok: false, errors: validation.errors, warnings: validation.warnings })
    }

    if (!config.adminStageToken) throw new Error('ADMIN_STAGE_API_TOKEN is not configured.')
    if (!config.unleashStageToken) throw new Error('UNLEASH_STAGE_API_TOKEN or UNLEASH_API_TOKEN is not configured.')

    const steps = []
    let unleashFeature = null
    let unleashEnable = null
    let unleashVariants = null
    let unleashStrategy = null
    let adminExperiment = null

    try {
      unleashFeature = await unleashRequest(unleash.featureEndpoint, config.unleashStageToken, {
        method: 'POST',
        body: JSON.stringify(unleash.featurePayload),
      })
      steps.push({ id: 'unleash-feature', status: 'success' })
    } catch (error) {
      const message = String(error.message ?? error)
      if (message.includes('409') || message.toLowerCase().includes('already')) {
        steps.push({ id: 'unleash-feature', status: 'exists', message })
      } else {
        throw error
      }
    }

    unleashEnable = await unleashRequest(unleash.enableEndpoint, config.unleashStageToken, { method: 'POST' })
    steps.push({ id: 'unleash-enable', status: 'success' })

    unleashVariants = await unleashRequest(unleash.variantsEndpoint, config.unleashStageToken, {
      method: 'PUT',
      body: JSON.stringify(unleash.variantsPayload),
    })
    steps.push({ id: 'unleash-variants', status: 'success' })

    unleashStrategy = await unleashRequest(unleash.strategyEndpoint, config.unleashStageToken, {
      method: 'POST',
      body: JSON.stringify(unleash.strategyPayload),
    })
    steps.push({ id: 'unleash-strategy', status: 'success' })

    try {
      adminExperiment = await adminStageRequest('/v1/admin/doubts/ask-ai/experiments', config.adminStageToken, {
        method: 'POST',
        body: JSON.stringify(validation.adminPayload),
      })
      steps.push({ id: 'admin-stage-experiment', status: 'success' })
    } catch (error) {
      steps.push({
        id: 'admin-stage-experiment',
        status: 'failed',
        message: error.message ?? String(error),
        cleanupRequired: true,
      })
      await maybePersistExperimentSync('experiment-create-stage', 'error', 'Admin stage create failed after Unleash setup.', {
        steps,
        adminPayload: validation.adminPayload,
        dsContract: validation.dsContract,
      })
      return json(res, 502, {
        ok: false,
        error: error.message ?? String(error),
        cleanupRequired: true,
        steps,
        adminPayload: validation.adminPayload,
        dsContract: validation.dsContract,
      })
    }

    await persistCreatedExperiment({
      adminPayload: validation.adminPayload,
      dsContract: validation.dsContract,
      adminExperiment,
      unleashFeature,
      unleashEnable,
      unleashVariants,
      unleashStrategy,
      unleash,
    })

    await maybePersistExperimentSync('experiment-create-stage', 'success', 'Created staging experiment in Unleash and Admin.', {
      steps,
      adminPayload: validation.adminPayload,
      dsContract: validation.dsContract,
    })

    return json(res, 200, {
      ok: true,
      steps,
      adminPayload: validation.adminPayload,
      dsContract: validation.dsContract,
      links: {
        adminStage: `https://admin-v2-stage.penpencil.co/askai-experiments?page=0&limit=20`,
        unleashStage: `${config.unleashStageApiUrl.replace(/\/$/, '')}/projects/${config.unleashProjectId}/features/${validation.adminPayload.unleashFeatureName}`,
      },
      adminExperiment,
      unleashFeature,
      unleashEnable,
      unleashVariants,
      unleashStrategy,
    })
  } catch (error) {
    await maybePersistExperimentSync('experiment-create-stage', 'error', error.message ?? String(error))
    return json(res, 500, { ok: false, error: error.message ?? String(error) })
  }
}

async function persistCreatedExperiment({ adminPayload, dsContract, adminExperiment, unleash, unleashFeature, unleashEnable, unleashVariants, unleashStrategy }) {
  const supabase = await maybePersistExperimentSync('experiment-create-stage-persist', 'started', 'Persisting created experiment mirror.')
  if (!supabase) return

  const externalId = adminExperiment?.data?._id ?? adminExperiment?._id ?? adminPayload.unleashFeatureName
  const now = new Date().toISOString()

  await supabase.from('experiment_configs').upsert(
    {
      id: `stage:${adminPayload.unleashFeatureName}`,
      environment: 'stage',
      name: adminPayload.name,
      experiment_type: adminPayload.experimentType,
      product_type: adminPayload.productType,
      status: adminPayload.status,
      source: 'dashboard-stage-create',
      unleash_feature_name: adminPayload.unleashFeatureName,
      unleash_experiment_name: adminPayload.unleashExperimentName,
      admin_experiment_id: externalId,
      admin_config_link: 'https://admin-v2-stage.penpencil.co/askai-experiments?page=0&limit=20',
      unleash_link: unleash.featureEndpoint.replace('/api/admin/projects/default/features', '/projects/default/features'),
      stickiness: adminPayload.stickiness,
      tags: adminPayload.tags,
      ds_contract: dsContract,
      payload: { adminExperiment, unleashFeature, unleashEnable, unleashVariants, unleashStrategy },
      updated_at: now,
    },
    { onConflict: 'id' },
  )

  await supabase.from('experiment_variants').upsert(
    dsContract.variants.map((variant) => ({
      id: `stage:${adminPayload.unleashFeatureName}:${variant.name}`,
      experiment_config_id: `stage:${adminPayload.unleashFeatureName}`,
      environment: 'stage',
      variant_name: variant.name,
      variant_role: variant.role,
      payload_value: variant.payloadValue,
      traffic_percent: variant.percent,
      payload: variant,
      updated_at: now,
    })),
    { onConflict: 'id' },
  )
}
