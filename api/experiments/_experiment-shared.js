import { assertRefreshSecret, getAdminClient, json, readRequestBody, refreshRun } from '../_shared.js'

export { json }

export const EXPERIMENT_TYPES = new Set(['LLM_MODEL', 'PROMPT', 'SYSTEM_BEHAVIOR'])
export const PRODUCT_TYPES = new Set(['LECTURE', 'OTT'])
export const ADMIN_STATUSES = new Set(['Active', 'Inactive'])

export async function readJsonBody(req) {
  const raw = await readRequestBody(req)
  if (!raw) return {}
  return JSON.parse(raw)
}

export function normalizeFeatureName(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-|-$/g, '')
}

export function normalizeStickiness(value) {
  const normalized = String(value ?? '').trim()
  if (normalized.toLowerCase() === 'user_id') return 'USER_ID'
  return normalized || 'USER_ID'
}

export function compactTags(tags = {}) {
  const cleaned = { onStream: Boolean(tags.onStream) }
  for (const key of ['batchId', 'examId', 'examName', 'subjectId', 'subjectName', 'chapterId', 'chapterName', 'classId', 'className', 'category']) {
    const value = String(tags[key] ?? '').trim()
    if (value) cleaned[key] = value
  }
  return cleaned
}

export function buildAdminPayload(input) {
  const experimentType = String(input.experimentType ?? 'PROMPT').trim().toUpperCase()
  const productType = String(input.productType ?? 'LECTURE').trim().toUpperCase()
  const status = String(input.status ?? 'Active').trim()
  const name = String(input.name ?? '').trim()
  const featureName = normalizeFeatureName(input.unleashFeatureName || name)

  return {
    name,
    unleashFeatureName: featureName,
    unleashExperimentName: normalizeFeatureName(input.unleashExperimentName || featureName),
    experimentType,
    productType,
    stickiness: normalizeStickiness(input.stickiness),
    tags: compactTags(input.tags),
    status,
  }
}

export function buildDsContract(input) {
  const adminPayload = buildAdminPayload(input)
  const variants = normalizeVariants(input)
  return {
    experimentName: adminPayload.name,
    unleashFeatureName: adminPayload.unleashFeatureName,
    unleashExperimentName: adminPayload.unleashExperimentName,
    experimentType: adminPayload.experimentType,
    productType: adminPayload.productType,
    stickiness: adminPayload.stickiness,
    variants: variants.map((variant) => ({
      name: variant.name,
      role: variant.role,
      payloadType: variant.payloadType,
      payloadValue: variant.payloadValue,
      percent: variant.percent,
      weightType: variant.weightType,
    })),
    scope: adminPayload.tags,
    runtimeExpectation:
      'Ask AI backend should read the assigned Unleash variant payload and route model, prompt, or system behavior according to this payload contract.',
  }
}

export function parseConstraints(value) {
  if (!value) return []
  if (Array.isArray(value)) return value
  if (typeof value !== 'string') return []
  const trimmed = value.trim()
  if (!trimmed) return []
  const parsed = JSON.parse(trimmed)
  if (!Array.isArray(parsed)) throw new Error('constraintsJson must be a JSON array.')
  return parsed
}

export function validateExperiment(input) {
  const errors = []
  const warnings = []
  const adminPayload = buildAdminPayload(input)
  const dsContract = buildDsContract(input)
  const variants = normalizeVariants(input)
  const totalSplit = variants.reduce((sum, variant) => sum + variant.percent, 0)
  const names = new Set()

  if (!adminPayload.name) errors.push('Name is required.')
  if (!adminPayload.unleashFeatureName) errors.push('Unleash feature name is required.')
  if (!EXPERIMENT_TYPES.has(adminPayload.experimentType)) errors.push('Experiment type must be LLM_MODEL, PROMPT, or SYSTEM_BEHAVIOR.')
  if (!PRODUCT_TYPES.has(adminPayload.productType)) errors.push('Product type must be LECTURE or OTT.')
  if (!ADMIN_STATUSES.has(adminPayload.status)) errors.push('Status must be Active or Inactive.')
  if (variants.length < 2) errors.push('Add at least one control and one target variant.')
  if (!variants.some((variant) => variant.role === 'control')) errors.push('At least one control variant is required.')
  if (!variants.some((variant) => variant.role === 'target')) errors.push('At least one target variant is required.')
  if (!variants.some((variant) => variant.weightType === 'variable')) errors.push('At least one variant must use variable weightType for Unleash.')
  for (const variant of variants) {
    if (!variant.name) errors.push('Every variant needs a name.')
    if (!variant.payloadValue) errors.push(`Variant "${variant.name || variant.id}" needs a payload value.`)
    if (names.has(variant.name)) errors.push(`Variant name "${variant.name}" is duplicated.`)
    names.add(variant.name)
    if (variant.percent < 0 || variant.percent > 100) errors.push(`Variant "${variant.name}" percent must be between 0 and 100.`)
    try {
      parseOverrides(variant.overridesJson)
    } catch (error) {
      errors.push(`Overrides JSON for "${variant.name}" is invalid: ${error.message}`)
    }
  }
  if (totalSplit !== 100) errors.push('Control and target percentages must add up to 100.')

  if (!adminPayload.tags.subjectId && !adminPayload.tags.chapterId && !adminPayload.tags.batchId && !adminPayload.tags.category) {
    warnings.push('No scope tag is set. This experiment may apply broadly if the backend does not add constraints.')
  }

  try {
    parseConstraints(input.constraintsJson ?? input.constraints)
  } catch (error) {
    errors.push(error.message)
  }

  return { errors, warnings, adminPayload, dsContract }
}

export function getBrokerConfig() {
  return {
    adminStageApiBase: process.env.ADMIN_STAGE_API_BASE ?? 'https://admin-stage-api.penpencil.co',
    adminStageToken: process.env.ADMIN_STAGE_API_TOKEN,
    unleashStageApiUrl: process.env.UNLEASH_STAGE_API_URL ?? process.env.UNLEASH_API_URL ?? 'https://unleash-stage.penpencil.co',
    unleashStageToken: process.env.UNLEASH_STAGE_API_TOKEN ?? process.env.UNLEASH_API_TOKEN,
    unleashProdApiUrl: process.env.UNLEASH_PROD_API_URL ?? 'https://unleash-prod.penpencil.co',
    unleashProdToken: process.env.UNLEASH_PROD_API_TOKEN,
    unleashProjectId: process.env.UNLEASH_PROJECT_ID ?? 'default',
    unleashStageEnvironment: process.env.UNLEASH_STAGE_ENVIRONMENT ?? 'development',
  }
}

export function buildUnleashPreview(input, config = getBrokerConfig()) {
  const adminPayload = buildAdminPayload(input)
  const dsContract = buildDsContract(input)
  const inputVariants = normalizeVariants(input)
  const featureName = adminPayload.unleashFeatureName
  const projectId = config.unleashProjectId
  const environment = config.unleashStageEnvironment
  const baseUrl = config.unleashStageApiUrl.replace(/\/$/, '')
  const constraints = parseConstraints(input.constraintsJson ?? input.constraints)
  const stickiness = adminPayload.stickiness === 'USER_ID' ? 'userId' : adminPayload.stickiness

  const variants = inputVariants.map((variant) => ({
    name: variant.name,
    weight: variant.percent * 10,
    weightType: variant.weightType,
    stickiness: variant.stickiness || stickiness,
    payload: { type: variant.payloadType, value: variant.payloadValue },
    overrides: parseOverrides(variant.overridesJson),
  }))

  return {
    featureEndpoint: `${baseUrl}/api/admin/projects/${encodeURIComponent(projectId)}/features`,
    enableEndpoint: `${baseUrl}/api/admin/projects/${encodeURIComponent(projectId)}/features/${encodeURIComponent(featureName)}/environments/${encodeURIComponent(environment)}/on`,
    variantsEndpoint: `${baseUrl}/api/admin/projects/${encodeURIComponent(projectId)}/features/${encodeURIComponent(featureName)}/variants-batch`,
    strategyEndpoint: `${baseUrl}/api/admin/projects/${encodeURIComponent(projectId)}/features/${encodeURIComponent(featureName)}/environments/${encodeURIComponent(environment)}/strategies`,
    featurePayload: {
      name: featureName,
      type: 'experiment',
      description: `Ask AI ${adminPayload.experimentType} experiment created from eval dashboard staging flow.`,
      impressionData: true,
      tags: [
        { type: 'product', value: 'ask-ai' },
        { type: 'experimentType', value: adminPayload.experimentType },
      ],
    },
    variantsPayload: {
      environments: [environment],
      variants,
    },
    strategyPayload: {
      name: 'flexibleRollout',
      title: `${adminPayload.name} staging rollout`,
      disabled: false,
      constraints,
      parameters: {
        rollout: '100',
        stickiness,
        groupId: featureName,
      },
    },
  }
}

export function normalizeVariants(input) {
  const legacyVariants = [
    {
      id: 'control',
      role: 'control',
      name: String(input.controlVariant ?? 'control-group'),
      payloadType: 'string',
      payloadValue: String(input.controlPayload ?? input.controlVariant ?? 'control'),
      percent: Number(input.controlPercent ?? 50),
      weightType: 'variable',
      stickiness: 'userId',
      overridesJson: '',
    },
    {
      id: 'target',
      role: 'target',
      name: String(input.targetVariant ?? 'target-group'),
      payloadType: 'string',
      payloadValue: String(input.targetPayload ?? input.targetVariant ?? 'target'),
      percent: Number(input.targetPercent ?? 50),
      weightType: 'fix',
      stickiness: 'userId',
      overridesJson: '',
    },
  ]
  const variants = Array.isArray(input.variants) && input.variants.length > 0 ? input.variants : legacyVariants
  return variants.map((variant) => ({
    id: String(variant.id ?? variant.name ?? Math.random()),
    role: variant.role === 'control' ? 'control' : 'target',
    name: String(variant.name ?? '').trim(),
    payloadType: ['json', 'csv', 'string', 'number'].includes(variant.payloadType) ? variant.payloadType : 'string',
    payloadValue: String(variant.payloadValue ?? '').trim(),
    percent: Number(variant.percent ?? 0),
    weightType: variant.weightType === 'variable' ? 'variable' : 'fix',
    stickiness: String(variant.stickiness ?? '').trim(),
    overridesJson: typeof variant.overridesJson === 'string' ? variant.overridesJson : JSON.stringify(variant.overrides ?? []),
  }))
}

function parseOverrides(value) {
  if (!value) return []
  const trimmed = String(value).trim()
  if (!trimmed) return []
  const parsed = JSON.parse(trimmed)
  if (!Array.isArray(parsed)) throw new Error('Expected a JSON array.')
  return parsed
}

export async function unleashRequest(url, token, options = {}) {
  if (!token) throw new Error('Unleash API token is not configured.')
  const response = await fetch(url, {
    ...options,
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      authorization: token,
      ...(options.headers ?? {}),
    },
  })
  const text = await response.text()
  const payload = text ? safeJson(text) : null
  if (!response.ok) {
    throw new Error(`Unleash ${response.status}: ${typeof payload === 'object' ? JSON.stringify(payload).slice(0, 500) : text.slice(0, 500)}`)
  }
  return payload
}

export async function adminStageRequest(path, token, options = {}) {
  if (!token) throw new Error('ADMIN_STAGE_API_TOKEN is not configured.')
  const config = getBrokerConfig()
  const response = await fetch(`${config.adminStageApiBase.replace(/\/$/, '')}${path}`, {
    ...options,
    headers: {
      accept: 'application/json, text/plain, */*',
      'content-type': 'application/json',
      authorization: `Bearer ${token}`,
      'client-type': 'ADMIN',
      'x-header': 'Authorization',
      ...(options.headers ?? {}),
    },
  })
  const text = await response.text()
  const payload = text ? safeJson(text) : null
  if (!response.ok) {
    throw new Error(`Admin stage ${response.status}: ${typeof payload === 'object' ? JSON.stringify(payload).slice(0, 500) : text.slice(0, 500)}`)
  }
  return payload
}

export async function maybePersistExperimentSync(source, status, message, payload = {}) {
  try {
    const supabase = getAdminClient()
    await refreshRun(supabase, source, status, message, payload)
    return supabase
  } catch {
    return null
  }
}

export function requireBrokerSecret(req) {
  return assertRefreshSecret(req)
}

export function methodNotAllowed(res) {
  return json(res, 405, { error: 'Method not allowed' })
}

function safeJson(text) {
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}
