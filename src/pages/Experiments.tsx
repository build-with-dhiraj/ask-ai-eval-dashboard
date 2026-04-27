import { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, ExternalLink, FlaskConical, RefreshCcw, RotateCcw, Save, ShieldCheck, XCircle } from 'lucide-react'
import { Card, CardBody, CardHeader } from '@/components/Card'
import { DataSourceBadge } from '@/components/DataSourceBadge'
import { LayerTag } from '@/components/LayerTag'
import { LinkedToolsStrip } from '@/components/LinkedToolsStrip'
import { PageHeader } from '@/components/PageHeader'
import { experimentReadouts } from '@/data/source'
import type { ExperimentImpact, ExperimentStatus } from '@/data/source'
import { useSupabaseExperimentConfigs, useSupabaseExperiments, type ExperimentConfigRow } from '@/data/supabaseSource'
import {
  adminStatuses,
  buildAdminPayload,
  buildDsContract,
  createTargetVariant,
  defaultExperimentForm,
  experimentTypes,
  payloadTypes,
  productTypes,
  validateExperimentForm,
  weightTypes,
  type BrokerPreview,
  type ExperimentFormState,
  type ExperimentTags,
  type ExperimentVariantInput,
} from '@/data/experimentHub'

const statusLabels: Record<ExperimentStatus, string> = {
  active: 'Active',
  needs_decision: 'Needs decision',
  guardrail_breach: 'Guardrail breach',
  shipped: 'Shipped',
  rolled_back: 'Rolled back',
  inconclusive: 'Inconclusive',
}

export function Experiments() {
  const experiments = useSupabaseExperiments()
  const experimentConfigs = useSupabaseExperimentConfigs()
  const [statusFilter, setStatusFilter] = useState<ExperimentStatus | 'all'>('all')
  const [form, setForm] = useState<ExperimentFormState>(defaultExperimentForm)
  const [actionSecret, setActionSecret] = useState('')
  const [brokerPreview, setBrokerPreview] = useState<BrokerPreview | null>(null)
  const [brokerResult, setBrokerResult] = useState<Record<string, unknown> | null>(null)
  const [brokerState, setBrokerState] = useState<'idle' | 'dry-running' | 'creating' | 'error'>('idle')
  const [brokerError, setBrokerError] = useState<string | null>(null)
  const [prodState, setProdState] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle')
  const [prodFeatures, setProdFeatures] = useState<ProdFeature[]>([])
  const [prodError, setProdError] = useState<string | null>(null)

  const validation = useMemo(() => validateExperimentForm(form), [form])
  const localPreview = useMemo(() => localDryRun(form), [form])

  const rows = useMemo(() => {
    if (statusFilter === 'all') return experiments.value
    return experiments.value.filter((exp) => exp.status === statusFilter)
  }, [experiments.value, statusFilter])

  const stageConfigs = useMemo(() => experimentConfigs.filter((config) => config.environment === 'stage'), [experimentConfigs])
  const prodConfigs = useMemo(() => experimentConfigs.filter((config) => config.environment === 'prod'), [experimentConfigs])

  const counts = useMemo(() => {
    return experiments.value.reduce(
      (acc, exp) => {
        acc[exp.status] += 1
        return acc
      },
      {
        active: 0,
        needs_decision: 0,
        guardrail_breach: 0,
        shipped: 0,
        rolled_back: 0,
        inconclusive: 0,
      } as Record<ExperimentStatus, number>,
    )
  }, [experiments.value])

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="Create and track Ask AI experiments"
          sub="Read production Unleash experiments safely, create staging experiments in one form, and hand QA/DS the exact control-target contract."
          layer="experiments"
        />
        <LinkedToolsStrip
          context="Experiments drill-out"
          links={[
            { id: 'metabase', label: 'Metabase · experiments', href: 'https://metabase-raven-data.penpencil.co/', hint: 'Control/test readouts' },
            { id: 'langfuse', label: 'Langfuse · datasets', href: 'https://cloud.langfuse.com/project/cmkw7vxej0002ad0735cqhx09/datasets', hint: 'Offline run history' },
            { id: 'slack', label: '#chakra-ai-product-ds', href: 'https://pwapp.slack.com/archives/C0A3G5S2XT', hint: 'Experiment Slack evidence' },
          ]}
        />
      </div>

      <Card>
        <CardHeader
          title="Production tracker"
          hint="Read-only view for already-created Unleash production experiments. This MVP never writes to production."
          action={<DataSourceBadge provenance={experiments.provenance} />}
        />
        <CardBody className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadProdFeatures()}
              className="inline-flex items-center gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--color-fg)] transition-colors hover:bg-[var(--color-bg-card-hover)]"
            >
              <RefreshCcw className="h-3.5 w-3.5" />
              {prodState === 'loading' ? 'Syncing prod read-only...' : 'Sync prod Unleash read-only'}
            </button>
            <span className="text-xs text-[var(--color-fg-muted)]">
              {prodConfigs.length} mirrored prod configs · {prodFeatures.length} latest API features
            </span>
            {prodError && <span className="text-xs text-[var(--color-danger)]">{prodError}</span>}
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {(prodFeatures.length > 0 ? prodFeatures : prodConfigs.map(configToProdFeature)).map((feature) => (
              <ProdFeatureCard key={feature.id} feature={feature} />
            ))}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Stage creator"
          hint="One save creates the Unleash stage feature/variants and the Admin stage Ask-AI experiment. Use dry-run first."
          action={<LayerTag layer="experiments" size="xs" />}
        />
        <CardBody className="space-y-5">
          <p className="text-xs text-[var(--color-fg-muted)]">
            {stageConfigs.length} staging experiment configs are currently mirrored in Supabase.
          </p>
          <div className="grid gap-4 lg:grid-cols-3">
            <TextField label="Name" value={form.name} onChange={(value) => updateForm('name', value)} required />
            <TextField label="Unleash Feature Name" value={form.unleashFeatureName} onChange={(value) => updateForm('unleashFeatureName', value)} required />
            <TextField label="Unleash Experiment Name" value={form.unleashExperimentName} onChange={(value) => updateForm('unleashExperimentName', value)} required />
            <SelectField label="Experiment Type" value={form.experimentType} options={experimentTypes} onChange={(value) => updateForm('experimentType', value as ExperimentFormState['experimentType'])} />
            <SelectField label="Product Type" value={form.productType} options={productTypes} onChange={(value) => updateForm('productType', value as ExperimentFormState['productType'])} />
            <TextField label="Stickiness" value={form.stickiness} onChange={(value) => updateForm('stickiness', value)} required />
          </div>

          <div>
            <div className="mb-2 text-xs font-medium uppercase tracking-wider text-[var(--color-fg-subtle)]">Scope Tags</div>
            <div className="grid gap-4 lg:grid-cols-4">
              <TextField label="Batch Id" value={form.tags.batchId ?? ''} onChange={(value) => updateTag('batchId', value)} />
              <TextField label="Exam Id" value={form.tags.examId ?? ''} onChange={(value) => updateTag('examId', value)} />
              <TextField label="Exam Name" value={form.tags.examName ?? ''} onChange={(value) => updateTag('examName', value)} />
              <TextField label="Subject Id" value={form.tags.subjectId ?? ''} onChange={(value) => updateTag('subjectId', value)} />
              <TextField label="Subject Name" value={form.tags.subjectName ?? ''} onChange={(value) => updateTag('subjectName', value)} />
              <TextField label="Chapter Id" value={form.tags.chapterId ?? ''} onChange={(value) => updateTag('chapterId', value)} />
              <TextField label="Chapter Name" value={form.tags.chapterName ?? ''} onChange={(value) => updateTag('chapterName', value)} />
              <TextField label="Class Id" value={form.tags.classId ?? ''} onChange={(value) => updateTag('classId', value)} />
              <TextField label="Class Name" value={form.tags.className ?? ''} onChange={(value) => updateTag('className', value)} />
              <TextField label="Category" value={form.tags.category ?? ''} onChange={(value) => updateTag('category', value)} />
              <SelectField label="Status" value={form.status} options={adminStatuses} onChange={(value) => updateForm('status', value as ExperimentFormState['status'])} />
              <label className="flex items-center gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-3 text-xs text-[var(--color-fg-muted)]">
                <input
                  type="checkbox"
                  checked={form.tags.onStream}
                  onChange={(event) => updateTag('onStream', event.target.checked)}
                />
                Is On Stream
              </label>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium uppercase tracking-wider text-[var(--color-fg-subtle)]">Unleash Development Variants</div>
                <p className="mt-1 text-xs text-[var(--color-fg-muted)]">Payload is the DS/runtime contract. Names are only experiment buckets.</p>
              </div>
              <button
                type="button"
                onClick={addTargetVariant}
                className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--color-fg)] transition-colors hover:bg-[var(--color-bg-card-hover)]"
              >
                Add target
              </button>
            </div>
            <div className="space-y-3">
              {form.variants.map((variant, index) => (
                <VariantEditor
                  key={variant.id}
                  variant={variant}
                  canRemove={variant.role !== 'control' && form.variants.length > 2}
                  onChange={(next) => updateVariant(index, next)}
                  onRemove={() => removeVariant(index)}
                />
              ))}
            </div>
          </div>

          <TextAreaField
            label="Optional Unleash Constraints JSON"
            value={form.constraintsJson}
            onChange={(value) => updateForm('constraintsJson', value)}
            placeholder='Example: [{"contextName":"subjectId","operator":"IN","values":["6731..."]}]'
          />

          <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
            <div className="space-y-3">
              <TextField
                label="Server Action Secret"
                value={actionSecret}
                onChange={setActionSecret}
                type="password"
                placeholder="Required only for Save; never stored"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void runDryRun()}
                  className="inline-flex items-center gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--color-fg)] transition-colors hover:bg-[var(--color-bg-card-hover)]"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {brokerState === 'dry-running' ? 'Dry-running...' : 'Dry-run payloads'}
                </button>
                <button
                  type="button"
                  onClick={() => void createStageExperiment()}
                  disabled={validation.errors.length > 0 || !actionSecret.trim()}
                  className="inline-flex items-center gap-2 rounded-md border border-[var(--color-danger)]/30 bg-[var(--color-danger)]/15 px-3 py-2 text-xs font-medium text-[var(--color-danger)] transition-colors hover:bg-[var(--color-danger)]/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  {brokerState === 'creating' ? 'Creating stage setup...' : 'Save to staging'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setForm(defaultExperimentForm)
                    setBrokerPreview(null)
                    setBrokerResult(null)
                    setBrokerError(null)
                  }}
                  className="inline-flex items-center gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs text-[var(--color-fg-muted)] transition-colors hover:text-[var(--color-fg)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>
              {brokerError && <p className="text-xs text-[var(--color-danger)]">{brokerError}</p>}
              {brokerResult && <ResultPanel result={brokerResult} />}
            </div>
            <ValidationPanel errors={validation.errors} warnings={validation.warnings} preview={brokerPreview ?? localPreview} />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Decision cards"
          hint="Existing experiment readouts. Live impact metrics require runtime logging of experiment_id and variant."
          action={<DataSourceBadge provenance={experiments.provenance} />}
        />
        <CardBody className="space-y-4">
          <div className="grid gap-3 md:grid-cols-5">
            <StatusTile label="Active" value={counts.active} tone="blue" onClick={() => setStatusFilter('active')} active={statusFilter === 'active'} />
            <StatusTile label="Needs decision" value={counts.needs_decision} tone="warn" onClick={() => setStatusFilter('needs_decision')} active={statusFilter === 'needs_decision'} />
            <StatusTile label="Guardrail breach" value={counts.guardrail_breach} tone="red" onClick={() => setStatusFilter('guardrail_breach')} active={statusFilter === 'guardrail_breach'} />
            <StatusTile label="Shipped" value={counts.shipped} tone="green" onClick={() => setStatusFilter('shipped')} active={statusFilter === 'shipped'} />
            <StatusTile label="Rolled back" value={counts.rolled_back} tone="muted" onClick={() => setStatusFilter('rolled_back')} active={statusFilter === 'rolled_back'} />
          </div>
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className="inline-flex items-center gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs text-[var(--color-fg-muted)] transition-colors hover:text-[var(--color-fg)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Show all
          </button>
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Metabase experiment readouts"
          hint="Production analytics source. If experiment metadata is missing in runtime logs, the dashboard says so explicitly."
          action={<DataSourceBadge provenance={experimentReadouts.provenance} />}
        />
        <CardBody>
          {experimentReadouts.value.length === 0 ? (
            <p className="text-xs leading-relaxed text-[var(--color-fg-muted)]">
              Instrumentation missing: production traces need `experiment_id`, `unleash_feature_name`, and `variant` before impact can be read safely from Metabase.
            </p>
          ) : (
            <div className="overflow-hidden rounded-lg border border-[var(--color-border)]">
              <div className="grid grid-cols-[1.3fr_1fr_0.8fr_0.8fr_0.7fr_0.7fr] bg-[var(--color-bg-elevated)] px-3 py-2 text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
                <span>Feature</span>
                <span>Variant</span>
                <span>Model</span>
                <span>Queries</span>
                <span>CSAT</span>
                <span>Latency</span>
              </div>
              {experimentReadouts.value.slice(0, 8).map((row) => (
                <div key={`${row.unleash_feature_name}:${row.variant}:${row.model}`} className="grid grid-cols-[1.3fr_1fr_0.8fr_0.8fr_0.7fr_0.7fr] border-t border-[var(--color-border)] px-3 py-2 text-xs text-[var(--color-fg-muted)]">
                  <span>{row.unleash_feature_name}</span>
                  <span>{row.variant}</span>
                  <span>{row.model}</span>
                  <span>{row.queries.toLocaleString()}</span>
                  <span>{row.csat_pct !== null ? `${row.csat_pct.toFixed(1)}%` : '—'}</span>
                  <span>{row.avg_processing_s !== null ? `${row.avg_processing_s.toFixed(1)}s` : '—'}</span>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        {rows.map((experiment) => (
          <ExperimentCard key={experiment.id} experiment={experiment} />
        ))}
      </div>
    </div>
  )

  function updateForm<K extends keyof ExperimentFormState>(key: K, value: ExperimentFormState[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function updateTag<K extends keyof ExperimentTags>(key: K, value: ExperimentTags[K]) {
    setForm((current) => ({ ...current, tags: { ...current.tags, [key]: value } }))
  }

  function updateVariant(index: number, variant: ExperimentVariantInput) {
    setForm((current) => ({
      ...current,
      variants: current.variants.map((item, itemIndex) => (itemIndex === index ? variant : item)),
    }))
  }

  function addTargetVariant() {
    setForm((current) => ({
      ...current,
      variants: [...current.variants, createTargetVariant(current.variants.filter((variant) => variant.role === 'target').length + 1)],
    }))
  }

  function removeVariant(index: number) {
    setForm((current) => ({
      ...current,
      variants: current.variants.filter((_, itemIndex) => itemIndex !== index),
    }))
  }

  async function runDryRun() {
    setBrokerState('dry-running')
    setBrokerError(null)
    setBrokerResult(null)
    try {
      const response = await fetch('/api/experiments/dry-run', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(form),
      })
      const payload = await readJsonResponse(response)
      if (!response.ok) throw new Error(payload.error ?? 'Dry-run failed.')
      setBrokerPreview(payload as BrokerPreview)
      setBrokerResult(payload)
      setBrokerState('idle')
    } catch (error) {
      const fallback = localDryRun(form)
      setBrokerPreview(fallback)
      setBrokerResult({
        ...fallback,
        note: 'Local dry-run fallback used because the dev server is Vite-only. Deployed/Vercel serverless API will run the broker dry-run.',
      })
      setBrokerState('idle')
      setBrokerError(error instanceof Error ? `Server dry-run unavailable locally: ${error.message}` : String(error))
    }
  }

  async function createStageExperiment() {
    setBrokerState('creating')
    setBrokerError(null)
    try {
      const response = await fetch('/api/experiments/create', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-refresh-secret': actionSecret },
        body: JSON.stringify(form),
      })
      const payload = await readJsonResponse(response)
      if (!response.ok) throw new Error(payload.error ?? 'Create failed.')
      setBrokerResult(payload)
      setBrokerState('idle')
    } catch (error) {
      setBrokerState('error')
      setBrokerError(error instanceof Error ? error.message : String(error))
    }
  }

  async function loadProdFeatures() {
    setProdState('loading')
    setProdError(null)
    try {
      const response = await fetch('/api/experiments/prod-sync')
      const payload = await readJsonResponse(response)
      if (!response.ok) throw new Error(payload.error ?? 'Prod sync failed.')
      setProdFeatures((payload.features ?? []) as ProdFeature[])
      setProdState('loaded')
    } catch (error) {
      setProdFeatures(fallbackProdFeatures())
      setProdState('loaded')
      setProdError(error instanceof Error ? `Using fallback prod data: ${error.message}` : String(error))
    }
  }
}

type ProdFeature = {
  id: string
  name: string
  environment: string
  description?: string
  type?: string
  stale?: boolean
  archived?: boolean
  link?: string
  variants?: Array<{ name?: string; weight?: number; payload?: { value?: string } }>
}

function configToProdFeature(config: ExperimentConfigRow): ProdFeature {
  return {
    id: config.id,
    name: config.unleash_feature_name ?? config.name,
    environment: config.environment,
    description: config.name,
    type: config.experiment_type ?? 'experiment',
    link: config.unleash_link ?? undefined,
    variants: config.experiment_variants?.map((variant) => ({
      name: variant.variant_name,
      weight: variant.traffic_percent ? variant.traffic_percent * 10 : undefined,
      payload: { value: variant.payload_value ?? undefined },
    })),
  }
}

async function readJsonResponse(response: Response) {
  const text = await response.text()
  try {
    return text ? JSON.parse(text) : {}
  } catch {
    throw new Error(`Expected JSON but received ${text.slice(0, 80) || response.statusText}`)
  }
}

function localDryRun(form: ExperimentFormState): BrokerPreview {
  const adminPayload = buildAdminPayload(form)
  const dsContract = buildDsContract(form)
  const validation = validateExperimentForm(form)
  const featureName = adminPayload.unleashFeatureName || 'feature-name'
  return {
    valid: validation.errors.length === 0,
    errors: validation.errors,
    warnings: validation.warnings,
    adminPayload,
    dsContract,
    unleash: {
      featureEndpoint: `/api/admin/projects/default/features`,
      enableEndpoint: `/api/admin/projects/default/features/${featureName}/environments/development/on`,
      variantsEndpoint: `/api/admin/projects/default/features/${featureName}/variants-batch`,
      strategyEndpoint: `/api/admin/projects/default/features/${featureName}/environments/development/strategies`,
      featurePayload: {
        name: featureName,
        type: 'experiment',
        description: `Ask AI ${adminPayload.experimentType} experiment created from eval dashboard staging flow.`,
        impressionData: true,
      },
      variantsPayload: {
        environments: ['development'],
        variants: dsContract.variants.map((variant) => ({
          name: variant.name,
          weight: variant.percent * 10,
          weightType: variant.weightType,
          stickiness: adminPayload.stickiness === 'USER_ID' ? 'userId' : adminPayload.stickiness,
          payload: { type: variant.payloadType, value: variant.payloadValue },
        })),
      },
      strategyPayload: {
        name: 'flexibleRollout',
        parameters: {
          rollout: '100',
          stickiness: adminPayload.stickiness === 'USER_ID' ? 'userId' : adminPayload.stickiness,
          groupId: featureName,
        },
      },
    },
  }
}

function fallbackProdFeatures(): ProdFeature[] {
  return [
    {
      id: 'prod:ask-ai-model-testing',
      name: 'ask-ai-model-testing',
      environment: 'prod',
      description: 'Fallback read-only card. Configure UNLEASH_PROD_API_TOKEN for live production sync.',
      type: 'experiment',
      variants: [
        { name: 'control', weight: 500, payload: { value: 'control' } },
        { name: 'target', weight: 500, payload: { value: 'target' } },
      ],
      link: 'https://unleash-prod.penpencil.co/projects/default/features/ask-ai-model-testing',
    },
  ]
}

function TextField({
  label,
  value,
  onChange,
  required,
  type = 'text',
  placeholder,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  required?: boolean
  type?: string
  placeholder?: string
}) {
  return (
    <label className="block text-xs">
      <span className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
        {label}
        {required ? ' *' : ''}
      </span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-xs text-[var(--color-fg)] outline-none transition-colors placeholder:text-[var(--color-fg-subtle)] focus:border-[var(--color-border-strong)]"
      />
    </label>
  )
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <label className="block text-xs">
      <span className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">{label}</span>
      <input
        type="number"
        min={0}
        max={100}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-1 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-xs text-[var(--color-fg)] outline-none transition-colors focus:border-[var(--color-border-strong)]"
      />
    </label>
  )
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: readonly string[]
  onChange: (value: string) => void
}) {
  return (
    <label className="block text-xs">
      <span className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-xs text-[var(--color-fg)] outline-none transition-colors focus:border-[var(--color-border-strong)]"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  )
}

function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
}) {
  return (
    <label className="block text-xs">
      <span className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={3}
        className="mt-1 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-xs text-[var(--color-fg)] outline-none transition-colors placeholder:text-[var(--color-fg-subtle)] focus:border-[var(--color-border-strong)]"
      />
    </label>
  )
}

function VariantEditor({
  variant,
  canRemove,
  onChange,
  onRemove,
}: {
  variant: ExperimentVariantInput
  canRemove: boolean
  onChange: (variant: ExperimentVariantInput) => void
  onRemove: () => void
}) {
  return (
    <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-0.5 text-[10px] uppercase tracking-wider text-[var(--color-fg-muted)]">
          {variant.role}
        </span>
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="text-xs text-[var(--color-danger)] transition-colors hover:underline"
          >
            Remove
          </button>
        )}
      </div>
      <div className="grid gap-3 lg:grid-cols-6">
        <SelectField
          label="Role"
          value={variant.role}
          options={['control', 'target']}
          onChange={(value) => onChange({ ...variant, role: value === 'control' ? 'control' : 'target' })}
        />
        <TextField label="Variant Name" value={variant.name} onChange={(value) => onChange({ ...variant, name: value })} required />
        <SelectField
          label="Payload Type"
          value={variant.payloadType}
          options={payloadTypes}
          onChange={(value) => onChange({ ...variant, payloadType: value as ExperimentVariantInput['payloadType'] })}
        />
        <TextField label="Payload Value" value={variant.payloadValue} onChange={(value) => onChange({ ...variant, payloadValue: value })} required />
        <NumberField label="Weight %" value={variant.percent} onChange={(value) => onChange({ ...variant, percent: value })} />
        <SelectField
          label="Weight Type"
          value={variant.weightType}
          options={weightTypes}
          onChange={(value) => onChange({ ...variant, weightType: value as ExperimentVariantInput['weightType'] })}
        />
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-[220px_1fr]">
        <TextField label="Stickiness" value={variant.stickiness} onChange={(value) => onChange({ ...variant, stickiness: value })} />
        <TextField
          label="Overrides JSON"
          value={variant.overridesJson}
          onChange={(value) => onChange({ ...variant, overridesJson: value })}
          placeholder='Example: [{"contextName":"userId","values":["..."]}]'
        />
      </div>
    </div>
  )
}

function ValidationPanel({
  errors,
  warnings,
  preview,
}: {
  errors: string[]
  warnings: string[]
  preview: BrokerPreview | null
}) {
  return (
    <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4">
      <div className="flex items-center gap-2">
        {errors.length === 0 ? <CheckCircle2 className="h-4 w-4 text-[var(--color-success)]" /> : <XCircle className="h-4 w-4 text-[var(--color-danger)]" />}
        <div className="text-sm font-medium text-[var(--color-fg)]">Validation and DS handoff</div>
      </div>
      <div className="mt-3 space-y-2 text-xs">
        {errors.length === 0 ? <p className="text-[var(--color-success)]">Payload is valid for dry-run.</p> : errors.map((error) => <p key={error} className="text-[var(--color-danger)]">{error}</p>)}
        {warnings.map((warning) => (
          <p key={warning} className="text-[var(--color-warning)]">{warning}</p>
        ))}
      </div>
      {preview?.dsContract && (
        <div className="mt-4 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] p-3 text-xs">
          <div className="mb-2 text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">DS contract</div>
          <KV label="Feature" value={preview.dsContract.unleashFeatureName} />
          <div className="mt-2 overflow-hidden rounded border border-[var(--color-border)]">
            <div className="grid grid-cols-[1fr_1fr_72px] bg-[var(--color-bg-elevated)] px-2 py-1 text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
              <span>Variant</span>
              <span>Payload</span>
              <span>Split</span>
            </div>
            {preview.dsContract.variants.map((variant) => (
              <div key={variant.name} className="grid grid-cols-[1fr_1fr_72px] border-t border-[var(--color-border)] px-2 py-1 text-[11px] text-[var(--color-fg-muted)]">
                <span>{variant.name}</span>
                <span>{variant.payloadValue}</span>
                <span>{variant.percent}%</span>
              </div>
            ))}
          </div>
          <p className="mt-2 leading-relaxed text-[var(--color-fg-muted)]">{preview.dsContract.runtimeExpectation}</p>
        </div>
      )}
      {preview?.unleash && (
        <div className="mt-3 rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] p-3 text-xs">
          <div className="mb-2 text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">Unleash development contract</div>
          <KV label="Variants API" value={preview.unleash.variantsEndpoint} />
          <KV label="Strategy API" value={preview.unleash.strategyEndpoint} />
          <pre className="mt-2 max-h-40 overflow-auto rounded bg-[var(--color-bg-elevated)] p-2 text-[10px] text-[var(--color-fg-muted)]">
            {JSON.stringify(preview.unleash.variantsPayload, null, 2)}
          </pre>
        </div>
      )}
    </div>
  )
}

function ResultPanel({ result }: { result: Record<string, unknown> }) {
  const ok = Boolean(result.ok)
  const links = result.links as { adminStage?: string; unleashStage?: string } | undefined
  const missingConfig = Array.isArray(result.missingConfig) ? result.missingConfig : []
  return (
    <div className={`rounded-md border p-3 text-xs ${ok ? 'border-[var(--color-success)]/30 bg-[var(--color-success)]/10' : 'border-[var(--color-warning)]/30 bg-[var(--color-warning)]/10'}`}>
      <div className="font-medium text-[var(--color-fg)]">{ok ? 'Broker response ready' : 'Broker returned warnings'}</div>
      {missingConfig.length > 0 && (
        <p className="mt-1 text-[var(--color-warning)]">Missing server config: {missingConfig.join(', ')}</p>
      )}
      {links && (
        <div className="mt-2 flex flex-wrap gap-2">
          {links.adminStage && <ExternalAnchor href={links.adminStage} label="Admin stage" />}
          {links.unleashStage && <ExternalAnchor href={links.unleashStage} label="Unleash stage" />}
        </div>
      )}
      <pre className="mt-3 max-h-52 overflow-auto rounded bg-[var(--color-bg)] p-2 text-[10px] text-[var(--color-fg-muted)]">
        {JSON.stringify(result, null, 2)}
      </pre>
    </div>
  )
}

function ProdFeatureCard({ feature }: { feature: ProdFeature }) {
  const variantText = feature.variants?.length
    ? feature.variants.map((variant) => `${variant.name ?? 'variant'}${variant.weight !== undefined ? `:${variant.weight / 10}%` : ''}`).join(' · ')
    : 'No variants detected'
  return (
    <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-[oklch(0.82_0.12_35)]" />
            <h3 className="text-sm font-medium text-[var(--color-fg)]">{feature.name}</h3>
          </div>
          <p className="mt-1 text-xs text-[var(--color-fg-muted)]">{feature.description || 'Production Unleash experiment feature'}</p>
        </div>
        <span className="rounded border border-[var(--color-border)] px-2 py-0.5 text-[10px] uppercase tracking-wider text-[var(--color-fg-muted)]">
          {feature.environment}
        </span>
      </div>
      <div className="mt-3 grid gap-2 text-xs md:grid-cols-2">
        <KV label="Type" value={feature.type ?? 'experiment'} />
        <KV label="Variants" value={variantText} />
        <KV label="Archived" value={feature.archived ? 'Yes' : 'No'} />
        <KV label="Stale" value={feature.stale ? 'Yes' : 'No'} />
      </div>
      {feature.link && (
        <div className="mt-3">
          <ExternalAnchor href={feature.link} label="Open Unleash" />
        </div>
      )}
    </div>
  )
}

function ExternalAnchor({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 rounded border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-2 py-1 text-[11px] text-[var(--color-fg-muted)] transition-colors hover:text-[var(--color-fg)]"
    >
      {label}
      <ExternalLink className="h-3 w-3" />
    </a>
  )
}

function StatusTile({
  label,
  value,
  tone,
  onClick,
  active,
}: {
  label: string
  value: number
  tone: 'blue' | 'warn' | 'red' | 'green' | 'muted'
  onClick: () => void
  active: boolean
}) {
  const toneClass =
    tone === 'red'
      ? 'text-[var(--color-danger)]'
      : tone === 'warn'
        ? 'text-[var(--color-warning)]'
        : tone === 'green'
          ? 'text-[var(--color-success)]'
          : tone === 'blue'
            ? 'text-[oklch(0.78_0.17_280)]'
            : 'text-[var(--color-fg-muted)]'

  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg border px-4 py-3 text-left transition-colors ${
        active ? 'border-[var(--color-border-strong)] bg-[var(--color-bg-card-hover)]' : 'border-[var(--color-border)] bg-[var(--color-bg-elevated)] hover:bg-[var(--color-bg-card-hover)]'
      }`}
    >
      <div className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">{label}</div>
      <div className={`mt-1 text-2xl font-semibold tabular ${toneClass}`}>{value}</div>
    </button>
  )
}

function ExperimentCard({ experiment }: { experiment: ExperimentImpact }) {
  const guardrailIcon =
    experiment.guardrail === 'pass' ? (
      <CheckCircle2 className="h-4 w-4 text-[var(--color-success)]" />
    ) : experiment.guardrail === 'breach' ? (
      <XCircle className="h-4 w-4 text-[var(--color-danger)]" />
    ) : (
      <AlertTriangle className="h-4 w-4 text-[var(--color-warning)]" />
    )

  return (
    <Card>
      <CardHeader
        title={experiment.name}
        hint={experiment.hypothesis}
        action={
          <div className="flex items-center gap-2">
            <LayerTag layer="experiments" size="xs" />
            <span className="rounded border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-2 py-0.5 text-[10px] uppercase tracking-wider text-[var(--color-fg-muted)]">
              {statusLabels[experiment.status]}
            </span>
          </div>
        }
      />
      <CardBody className="space-y-4">
        <div className="grid gap-3 md:grid-cols-3">
          <Readout label="CSAT delta" value={`${experiment.csatDelta > 0 ? '+' : ''}${experiment.csatDelta.toFixed(2)}pp`} tone={experiment.csatDelta >= 0 ? 'ok' : 'warn'} />
          <Readout label="Latency delta" value={`${experiment.latencyDeltaS > 0 ? '+' : ''}${experiment.latencyDeltaS.toFixed(2)}s`} tone={experiment.latencyDeltaS <= 0 ? 'ok' : 'warn'} />
          <Readout label="Cost delta" value={`${experiment.costDeltaPct > 0 ? '+' : ''}${experiment.costDeltaPct.toFixed(1)}%`} tone={experiment.costDeltaPct <= 0 ? 'ok' : 'warn'} />
        </div>
        <div className="grid gap-2 text-xs md:grid-cols-2">
          <KV label="Control" value={experiment.control} />
          <KV label="Test" value={experiment.test} />
          <KV label="Scope" value={experiment.scope} />
          <KV label="Rollout" value={experiment.rollout} />
          <KV label="Owner" value={experiment.owner} />
          <KV label="Reviewer" value={experiment.reviewer} />
          <KV label="Sample" value={`${experiment.sampleControl.toLocaleString()} / ${experiment.sampleTest.toLocaleString()}`} />
          <KV label="Decision" value={experiment.decision} />
        </div>
        <div className="flex items-start gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3">
          {guardrailIcon}
          <div>
            <div className="text-xs font-medium text-[var(--color-fg)]">Next action</div>
            <p className="mt-1 text-xs leading-relaxed text-[var(--color-fg-muted)]">{experiment.nextAction}</p>
            <p className="mt-1 text-[10px] text-[var(--color-fg-subtle)]">Source: {experiment.source}</p>
          </div>
        </div>
      </CardBody>
    </Card>
  )
}

function Readout({ label, value, tone }: { label: string; value: string; tone?: 'ok' | 'warn' }) {
  return (
    <div className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">{label}</div>
      <div className={`mt-1 text-lg font-semibold tabular ${tone === 'warn' ? 'text-[var(--color-warning)]' : 'text-[var(--color-success)]'}`}>{value}</div>
    </div>
  )
}

function KV({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1.5">
      <span className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">{label}</span>
      <span className="text-right text-[11px] text-[var(--color-fg-muted)]">{value}</span>
    </div>
  )
}
