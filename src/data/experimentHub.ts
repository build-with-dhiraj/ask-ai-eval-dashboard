export const experimentTypes = ['LLM_MODEL', 'PROMPT', 'SYSTEM_BEHAVIOR'] as const
export const productTypes = ['LECTURE', 'OTT'] as const
export const adminStatuses = ['Active', 'Inactive'] as const
export const payloadTypes = ['string', 'json', 'number', 'csv'] as const
export const variantRoles = ['control', 'target'] as const
export const weightTypes = ['variable', 'fix'] as const

export type AskAiExperimentType = (typeof experimentTypes)[number]
export type AskAiProductType = (typeof productTypes)[number]
export type AdminExperimentStatus = (typeof adminStatuses)[number]
export type VariantPayloadType = (typeof payloadTypes)[number]
export type VariantRole = (typeof variantRoles)[number]
export type VariantWeightType = (typeof weightTypes)[number]

export type ExperimentTags = {
  onStream: boolean
  batchId?: string
  examId?: string
  examName?: string
  subjectId?: string
  subjectName?: string
  chapterId?: string
  chapterName?: string
  classId?: string
  className?: string
  category?: string
}

export type ExperimentFormState = {
  name: string
  unleashFeatureName: string
  unleashExperimentName: string
  experimentType: AskAiExperimentType
  productType: AskAiProductType
  stickiness: string
  status: AdminExperimentStatus
  tags: ExperimentTags
  variants: ExperimentVariantInput[]
  constraintsJson: string
}

export type ExperimentVariantInput = {
  id: string
  role: VariantRole
  name: string
  payloadType: VariantPayloadType
  payloadValue: string
  percent: number
  weightType: VariantWeightType
  stickiness: string
  overridesJson: string
}

export type AdminExperimentPayload = {
  name: string
  unleashFeatureName: string
  unleashExperimentName: string
  experimentType: AskAiExperimentType
  productType: AskAiProductType
  stickiness: string
  tags: ExperimentTags
  status: AdminExperimentStatus
}

export type DsContract = {
  experimentName: string
  unleashFeatureName: string
  unleashExperimentName: string
  experimentType: AskAiExperimentType
  productType: AskAiProductType
  stickiness: string
  variants: Array<{
    name: string
    role: VariantRole
    payloadType: VariantPayloadType
    payloadValue: string
    percent: number
    weightType: VariantWeightType
  }>
  scope: ExperimentTags
  runtimeExpectation: string
}

export type BrokerPreview = {
  valid: boolean
  errors: string[]
  warnings: string[]
  adminPayload: AdminExperimentPayload
  dsContract: DsContract
  unleash: {
    featureEndpoint: string
    enableEndpoint: string
    variantsEndpoint: string
    strategyEndpoint: string
    featurePayload: Record<string, unknown>
    variantsPayload: Record<string, unknown>
    strategyPayload: Record<string, unknown>
  }
}

export const defaultExperimentForm: ExperimentFormState = {
  name: '',
  unleashFeatureName: '',
  unleashExperimentName: '',
  experimentType: 'PROMPT',
  productType: 'LECTURE',
  stickiness: 'USER_ID',
  status: 'Active',
  tags: {
    onStream: false,
  },
  variants: [
    {
      id: 'control',
      role: 'control',
      name: 'control-group',
      payloadType: 'string',
      payloadValue: 'old_ui',
      percent: 50,
      weightType: 'variable',
      stickiness: 'userId',
      overridesJson: '',
    },
    {
      id: 'target',
      role: 'target',
      name: 'target-group',
      payloadType: 'string',
      payloadValue: 'new_ui',
      percent: 50,
      weightType: 'fix',
      stickiness: 'userId',
      overridesJson: '',
    },
  ],
  constraintsJson: '',
}

export function normalizeFeatureName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-|-$/g, '')
}

export function normalizeStickiness(value: string): string {
  const normalized = value.trim()
  if (normalized.toLowerCase() === 'user_id') return 'USER_ID'
  return normalized || 'USER_ID'
}

export function compactTags(tags: ExperimentTags): ExperimentTags {
  const cleaned: ExperimentTags = { onStream: Boolean(tags.onStream) }
  for (const key of ['batchId', 'examId', 'examName', 'subjectId', 'subjectName', 'chapterId', 'chapterName', 'classId', 'className', 'category'] as const) {
    const value = tags[key]?.trim()
    if (value) cleaned[key] = value
  }
  return cleaned
}

export function buildAdminPayload(form: ExperimentFormState): AdminExperimentPayload {
  return {
    name: form.name.trim(),
    unleashFeatureName: normalizeFeatureName(form.unleashFeatureName || form.name),
    unleashExperimentName: normalizeFeatureName(form.unleashExperimentName || form.unleashFeatureName || form.name),
    experimentType: form.experimentType,
    productType: form.productType,
    stickiness: normalizeStickiness(form.stickiness),
    tags: compactTags(form.tags),
    status: form.status,
  }
}

export function buildDsContract(form: ExperimentFormState): DsContract {
  const adminPayload = buildAdminPayload(form)
  const variants = normalizeVariants(form)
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

export function validateExperimentForm(form: ExperimentFormState): { errors: string[]; warnings: string[] } {
  const errors: string[] = []
  const warnings: string[] = []
  const adminPayload = buildAdminPayload(form)
  const variants = normalizeVariants(form)
  const totalSplit = variants.reduce((sum, variant) => sum + variant.percent, 0)
  const names = new Set<string>()

  if (!adminPayload.name) errors.push('Name is required.')
  if (!adminPayload.unleashFeatureName) errors.push('Unleash feature name is required.')
  if (!experimentTypes.includes(adminPayload.experimentType)) {
    errors.push('Experiment type must be LLM_MODEL, PROMPT, or SYSTEM_BEHAVIOR.')
  }
  if (!adminStatuses.includes(adminPayload.status)) errors.push('Status must be Active or Inactive.')
  if (!productTypes.includes(adminPayload.productType)) errors.push('Product type must be LECTURE or OTT.')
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
    if (variant.overridesJson.trim()) {
      try {
        const parsed = JSON.parse(variant.overridesJson)
        if (!Array.isArray(parsed)) errors.push(`Overrides for "${variant.name}" must be a JSON array.`)
      } catch {
        errors.push(`Overrides JSON for "${variant.name}" is invalid.`)
      }
    }
  }
  if (totalSplit !== 100) errors.push('Control and target percentages must add up to 100.')

  if (!adminPayload.tags.subjectId && !adminPayload.tags.chapterId && !adminPayload.tags.batchId && !adminPayload.tags.category) {
    warnings.push('No scope tag is set. This experiment may apply broadly if the backend does not add constraints.')
  }
  if (adminPayload.stickiness !== 'USER_ID') {
    warnings.push(`Stickiness will be sent as "${adminPayload.stickiness}". Confirm this matches the Ask AI runtime.`)
  }

  if (form.constraintsJson.trim()) {
    try {
      const parsed = JSON.parse(form.constraintsJson)
      if (!Array.isArray(parsed)) warnings.push('Constraints JSON should be an array of Unleash constraints.')
    } catch {
      errors.push('Constraints JSON is not valid JSON.')
    }
  }

  return { errors, warnings }
}

export function createTargetVariant(index: number): ExperimentVariantInput {
  return {
    id: `target-${Date.now()}-${index}`,
    role: 'target',
    name: index === 1 ? 'target-group' : `target-${index}`,
    payloadType: 'string',
    payloadValue: `target_${index}`,
    percent: 0,
    weightType: 'fix',
    stickiness: 'userId',
    overridesJson: '',
  }
}

export function normalizeVariants(form: ExperimentFormState): ExperimentVariantInput[] {
  return form.variants.map((variant) => ({
    ...variant,
    name: variant.name.trim(),
    payloadValue: variant.payloadValue.trim(),
    stickiness: variant.stickiness.trim() || (form.stickiness === 'USER_ID' ? 'userId' : form.stickiness),
    percent: Number(variant.percent) || 0,
  }))
}
