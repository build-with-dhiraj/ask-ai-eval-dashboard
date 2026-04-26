import { ArrowRight, Check, Clock, AlertTriangle, FileJson, ExternalLink } from 'lucide-react'
import { Card, CardBody, CardHeader } from '@/components/Card'
import { LinkedToolsStrip } from '@/components/LinkedToolsStrip'
import { PageHeader } from '@/components/PageHeader'
import { RuleBadge } from '@/components/RuleBadge'
import { LayerTag } from '@/components/LayerTag'
import { StatusDot } from '@/components/StatusDot'
import { DataSourceBadge } from '@/components/DataSourceBadge'
import {
  judgeRuns,
  judgeRunsProvenance,
  langfuseCatalogue,
  langfuseCatalogueProvenance,
  sampleRunStatus,
  sampleRunStatusProvenance,
  selfLearningOutflow,
  smeQueue,
} from '@/data/source'
import { useSupabaseMetricContracts } from '@/data/supabaseSource'
import { fmtCompact } from '@/lib/utils'

export function ProductionEval() {
  const metricContracts = useSupabaseMetricContracts()
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="Is our evaluation loop closing?"
          sub="Sampling cadence, judge health, SME portal, prompt-fix outflow, and the production prompt currently deployed."
          layer="production-eval"
        />
        <LinkedToolsStrip
          context="Production Eval drill-out"
          links={[
            { id: 'langfuse', label: 'Langfuse · evaluators', href: 'https://cloud.langfuse.com/project/cmkw7vxej0002ad0735cqhx09/evals/templates', hint: 'All 29 evaluators' },
            { id: 'metabase', label: 'Metabase · Evals', href: 'https://metabase.pwapp.in/dashboard/ask-ai?tab=evals', hint: 'Production CSAT panels' },
            { id: 'slack', label: '#chakra-ai-product-ds', href: 'https://pwapp.slack.com/archives/C08CHAKRA', hint: 'Eval alerts' },
          ]}
        />
      </div>

      {/* Wired-up status — the honest gap */}
      <Card>
        <CardHeader
          title="Langfuse setup status"
          hint="What's deployed in Langfuse vs what's wired. The gap is the loop being open."
          action={<DataSourceBadge provenance={langfuseCatalogueProvenance} />}
        />
        <CardBody className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          <SetupStat
            label="Prompts"
            value={langfuseCatalogue.prompts.length}
            sub="In Langfuse, all labels"
            tone="ok"
          />
          <SetupStat
            label="Master Judge"
            value={`v${langfuseCatalogue.masterJudgePrompt.version}`}
            sub="chakra_master_judge_test_5D · production"
            tone="ok"
          />
          <SetupStat
            label="Evaluators"
            value={langfuseCatalogue.evaluators.length}
            sub="29 defined (project + managed)"
            tone="ok"
          />
          <SetupStat
            label="Eval rules wired"
            value={langfuseCatalogue.evaluationRules.length}
            sub={
              langfuseCatalogue.evaluationRules.length === 0
                ? 'BLOCKER. No rule fires Master Judge on production.'
                : 'Firing'
            }
            tone={langfuseCatalogue.evaluationRules.length === 0 ? 'warn' : 'ok'}
          />
          <SetupStat
            label="Datasets (golden)"
            value={langfuseCatalogue.datasets.length}
            sub="JEE Physics 5C, Quadratic Eqns, etc."
            tone="ok"
          />
          <SetupStat
            label="CSAT scores (14d)"
            value={fmtCompact(langfuseCatalogue.csatNow.rated)}
            sub={`${langfuseCatalogue.csatNow.up} up · ${langfuseCatalogue.csatNow.down} down`}
            tone="ok"
          />
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Metric contract registry"
          hint="Every decision-safe card needs a question, denominator, source of truth, owner, cadence, and action trigger."
          action={<DataSourceBadge provenance={metricContracts.provenance} />}
        />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] text-left text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
                <th className="px-5 py-3 font-medium">Question</th>
                <th className="px-2 py-3 font-medium">Metric</th>
                <th className="px-2 py-3 font-medium">Denominator</th>
                <th className="px-2 py-3 font-medium">Owner</th>
                <th className="px-5 py-3 font-medium">Action trigger</th>
              </tr>
            </thead>
            <tbody>
              {metricContracts.value.map((metric) => (
                <tr key={metric.id} className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-bg-card-hover)]">
                  <td className="px-5 py-3 text-[var(--color-fg)]">{metric.question}</td>
                  <td className="px-2 py-3 text-[var(--color-fg-muted)]">{metric.metricName}</td>
                  <td className="px-2 py-3 text-[11px] text-[var(--color-fg-muted)]">{metric.denominator}</td>
                  <td className="px-2 py-3 text-[var(--color-fg-muted)]">{metric.owner}</td>
                  <td className="px-5 py-3 text-[11px] text-[var(--color-fg-muted)]">{metric.actionTrigger}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Sampling pipeline */}
      <Card>
        <CardHeader
          title="Sampling pipeline"
          hint="10% upvoted + 10% downvoted + 10% no-voted → Master Judge → NOT_JUDGABLE escalation → SME portal → prompt patches."
          action={
            <div className="flex items-center gap-2">
              <DataSourceBadge provenance={sampleRunStatusProvenance} />
              <RuleBadge ruleId="rule-sampling-stalled" label="firing" />
            </div>
          }
        />
        <CardBody>
          <SamplingPipeline />
        </CardBody>
      </Card>

      {/* Judge health + Self-learning outflow */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Judge run health (real, 90d offline)"
            hint="Real numbers across all sdk-experiment dataset runs. Confusion-matrix derived from the chakra_master_judge_test_5D runs vs SME ground truth."
            action={
              <div className="flex items-center gap-2">
                <DataSourceBadge provenance={judgeRunsProvenance} />
                <RuleBadge ruleId="rule-not-judgable" label="not_judgable" />
              </div>
            }
          />
          <CardBody className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <JudgeStat
              label="Total verdicts"
              value={fmtCompact(judgeRuns.bands.total)}
              sub={`PASS ${judgeRuns.bands.PASS} · NEUTRAL ${judgeRuns.bands.NEUTRAL} · FAIL ${judgeRuns.bands.FAIL}`}
            />
            <JudgeStat
              label="True positives"
              value={String(judgeRuns.confusion.TP)}
              sub="Judge said FAIL, SME confirmed FAIL"
              tone="ok"
            />
            <JudgeStat
              label="False positives"
              value={String(judgeRuns.confusion.FP)}
              sub="Judge said FAIL, SME said PASS — over-strict"
              tone="warn"
            />
            <JudgeStat
              label="False negatives"
              value={String(judgeRuns.confusion.FN)}
              sub="Judge said PASS, SME said FAIL — missed"
              tone="warn"
            />
            <JudgeStat
              label="Precision"
              value={`${((judgeRuns.confusion.precision ?? 0) * 100).toFixed(1)}%`}
              sub="TP / (TP + FP). High = trust judge FAILs."
              tone={(judgeRuns.confusion.precision ?? 0) >= 0.85 ? 'ok' : 'warn'}
            />
            <JudgeStat
              label="Recall"
              value={`${((judgeRuns.confusion.recall ?? 0) * 100).toFixed(1)}%`}
              sub="TP / (TP + FN). Low = judge is missing real failures."
              tone={(judgeRuns.confusion.recall ?? 0) >= 0.85 ? 'ok' : 'warn'}
            />
            <JudgeStat
              label="Judge–SME band match"
              value={`${((judgeRuns.scores.bandMatchSme?.avg_value ?? 0) * 100).toFixed(0)}%`}
              sub={`${judgeRuns.scores.bandMatchSme?.count_count ?? '0'} dual-rated. KR target ≥ 85%.`}
              tone={(judgeRuns.scores.bandMatchSme?.avg_value ?? 0) >= 0.85 ? 'ok' : 'warn'}
            />
            <JudgeStat
              label="Judge errors"
              value={String(judgeRuns.judgeErrors)}
              sub="Azure SDK attribute errors — judge crashed mid-run"
              tone={judgeRuns.judgeErrors > 0 ? 'warn' : 'ok'}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Self-learning loop outflow"
            hint="Last 7 days of the SME-verdict → prompt-patch loop. Internals deferred; this is the outflow only."
            action={<LayerTag layer="production-eval" />}
          />
          <CardBody>
            <ul className="space-y-3">
              <OutflowRow value={selfLearningOutflow.smeVerdicts} label="SME verdicts" sub="written as scores into Langfuse" />
              <ArrowDown />
              <OutflowRow value={selfLearningOutflow.promptPatchesProposed} label="Prompt patches proposed" sub="surfaced to DS via /production-eval" />
              <ArrowDown />
              <OutflowRow value={selfLearningOutflow.promptPatchesDeployed} label="Patches deployed" sub="rolled out to Chakra production prompt" tone="ok" />
              <div className="mt-2 flex flex-col gap-1 rounded-md border border-[var(--color-success)]/30 bg-[var(--color-success)]/5 px-3 py-2.5">
                <span className="text-[10px] uppercase tracking-wider text-[var(--color-success)]">Net effect</span>
                <span className="tabular text-base font-semibold text-[var(--color-fg)]">
                  +{selfLearningOutflow.avgAccuracyDelta.toFixed(1)}pp accuracy · +{selfLearningOutflow.avgCsatDelta.toFixed(1)}pp CSAT
                </span>
                <span className="text-[10px] text-[var(--color-fg-muted)]">Rolling 7d average across deployed patches.</span>
              </div>
            </ul>
          </CardBody>
        </Card>
      </div>

      {/* SME queue */}
      <Card>
        <CardHeader
          title="SME portal queue"
          hint="Per CEO-mandated downvote routing PRD. SLA 12-24h. Anything red = escalate."
          action={
            <div className="flex items-center gap-2">
              <DataSourceBadge provenance={smeQueue.provenance} />
              <RuleBadge ruleId="rule-sme-queue" label="oldest > 24h" />
            </div>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] text-left text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
                <th className="px-5 py-3 font-medium">Chapter</th>
                <th className="px-2 py-3 font-medium">Subject</th>
                <th className="px-2 py-3 font-medium text-right">Pending</th>
                <th className="px-2 py-3 font-medium">SME</th>
                <th className="px-2 py-3 font-medium text-right">Oldest pending</th>
                <th className="px-5 py-3 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {smeQueue.value.map((row) => (
                <tr
                  key={`${row.chapter}-${row.smeAssigned}`}
                  className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-bg-card-hover)] transition-colors"
                >
                  <td className="px-5 py-3 text-[var(--color-fg)]">{row.chapter}</td>
                  <td className="px-2 py-3 text-[var(--color-fg-muted)]">{row.subject}</td>
                  <td className="px-2 py-3 text-right tabular text-[var(--color-fg)]">{row.samplesPending}</td>
                  <td className="px-2 py-3 text-[var(--color-fg-muted)]">{row.smeAssigned}</td>
                  <td
                    className={`px-2 py-3 text-right tabular ${
                      row.oldestPendingHours > row.tatTargetHours
                        ? 'text-[var(--color-danger)]'
                        : row.oldestPendingHours > row.tatTargetHours * 0.85
                          ? 'text-[var(--color-warning)]'
                          : 'text-[var(--color-fg-muted)]'
                    }`}
                  >
                    {row.oldestPendingHours}h / {row.tatTargetHours}h target
                  </td>
                  <td className="px-5 py-3 text-right">
                    <span className="inline-flex items-center gap-1.5">
                      <StatusDot status={row.status} />
                      <span className="text-[10px] uppercase tracking-wider text-[var(--color-fg-muted)]">
                        {row.status === 'red' ? 'breach' : row.status === 'yellow' ? 'watch' : 'on track'}
                      </span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Production prompt — the real Master Judge v7 */}
      <Card>
        <CardHeader
          title={`Production prompt: ${langfuseCatalogue.masterJudgePrompt.name} v${langfuseCatalogue.masterJudgePrompt.version}`}
          hint="The actual chat prompt deployed to Langfuse (production label). This is the contract every score is written against."
          action={
            <div className="flex items-center gap-2">
              <DataSourceBadge provenance={langfuseCatalogueProvenance} />
              <a
                href="https://cloud.langfuse.com/project/cmkw7vxej0002ad0735cqhx09/prompts/chakra_master_judge_test_5D"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-2 py-0.5 text-[10px] uppercase tracking-wider text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]"
              >
                Open in Langfuse <ExternalLink className="h-3 w-3" />
              </a>
              <span className="inline-flex items-center gap-1 rounded border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-2 py-0.5 text-[10px] uppercase tracking-wider text-[var(--color-fg-muted)]">
                <FileJson className="h-3 w-3" /> chat prompt
              </span>
            </div>
          }
        />
        <CardBody>
          <ProductionPromptPanel />
        </CardBody>
      </Card>

      {/* Datasets + Evaluators ledger */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Golden datasets"
            hint="Snapshot of datasets in Langfuse. Pre-deploy regression runs use these."
            action={<DataSourceBadge provenance={langfuseCatalogueProvenance} />}
          />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-left text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-2 py-3 font-medium">Description</th>
                  <th className="px-5 py-3 font-medium text-right">Created</th>
                </tr>
              </thead>
              <tbody>
                {langfuseCatalogue.datasets.map((d) => (
                  <tr key={d.id} className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-bg-card-hover)]">
                    <td className="px-5 py-3 font-mono text-[var(--color-fg)] text-[12px]">{d.name}</td>
                    <td className="px-2 py-3 text-[var(--color-fg-muted)] text-[11px]">{d.description ?? '—'}</td>
                    <td className="px-5 py-3 text-right tabular text-[10px] text-[var(--color-fg-subtle)]">{d.createdAt.slice(0, 10)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Evaluator catalogue"
            hint="Defined in Langfuse but not all wired. Project-scope are PW custom; managed are Langfuse defaults."
            action={<DataSourceBadge provenance={langfuseCatalogueProvenance} />}
          />
          <div className="max-h-[420px] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-[var(--color-bg-card)]">
                <tr className="border-b border-[var(--color-border)] text-left text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-2 py-3 font-medium">Scope</th>
                  <th className="px-5 py-3 font-medium text-right">Rules wired</th>
                </tr>
              </thead>
              <tbody>
                {langfuseCatalogue.evaluators
                  .slice()
                  .sort((a, b) => (a.scope === b.scope ? a.name.localeCompare(b.name) : a.scope === 'project' ? -1 : 1))
                  .map((e) => (
                    <tr key={e.id} className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-bg-card-hover)]">
                      <td className="px-5 py-3 font-mono text-[var(--color-fg)] text-[12px]">{e.name}</td>
                      <td className="px-2 py-3">
                        <span
                          className={`rounded-full border px-1.5 py-0.5 text-[9px] uppercase tracking-wider ${
                            e.scope === 'project'
                              ? 'border-[oklch(0.65_0.19_280_/_0.30)] bg-[oklch(0.65_0.19_280_/_0.10)] text-[oklch(0.78_0.17_280)]'
                              : 'border-[var(--color-border)] bg-[var(--color-bg-elevated)] text-[var(--color-fg-muted)]'
                          }`}
                        >
                          {e.scope}
                        </span>
                      </td>
                      <td
                        className={`px-5 py-3 text-right tabular ${
                          e.evaluationRuleCount > 0 ? 'text-[var(--color-success)]' : 'text-[var(--color-fg-subtle)]'
                        }`}
                      >
                        {e.evaluationRuleCount}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  )
}

function SamplingPipeline() {
  const stages = [
    {
      id: 'sample',
      label: 'Sample',
      sub: '10% upvoted · 10% downvoted · 10% no-voted',
      icon: Clock,
      tone: 'ok' as const,
      detail: `${fmtCompact(sampleRunStatus.upvotedSampled + sampleRunStatus.downvotedSampled + sampleRunStatus.noVoteSampled)} / 24h`,
    },
    {
      id: 'judge',
      label: 'Master Judge v7',
      sub: 'PASS / NEUTRAL / FAIL + 17 rubric tags + confidence',
      icon: Check,
      tone: 'ok' as const,
      detail: `${fmtCompact(sampleRunStatus.judgeAgreed + sampleRunStatus.judgeDisagreed)} scored`,
    },
    {
      id: 'escalate',
      label: 'NOT_JUDGABLE',
      sub: 'Auto-escalates ambiguous cases to SME portal',
      icon: AlertTriangle,
      tone: 'warn' as const,
      detail: `${sampleRunStatus.notJudgable} / 24h`,
    },
    {
      id: 'sme',
      label: 'SME portal',
      sub: 'Same rubric · Pass / Neutral / Fail · 12-24h TAT',
      icon: Check,
      tone: 'ok' as const,
      detail: `${sampleRunStatus.smeAudited} verdicts / 24h`,
    },
    {
      id: 'loop',
      label: 'Self-learning loop',
      sub: 'Verdicts → prompt patches → deploy → measure',
      icon: Check,
      tone: 'ok' as const,
      detail: `${selfLearningOutflow.promptPatchesDeployed} patches / 7d`,
    },
  ]

  return (
    <div className="grid grid-cols-1 items-stretch gap-2 lg:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr_auto_1fr]">
      {stages.flatMap((s, idx) => {
        const Icon = s.icon
        const tone =
          s.tone === 'warn'
            ? 'border-[var(--color-warning)]/30 bg-[var(--color-warning)]/5'
            : 'border-[var(--color-success)]/20 bg-[var(--color-success)]/5'
        const iconTone = s.tone === 'warn' ? 'text-[var(--color-warning)]' : 'text-[var(--color-success)]'
        const stage = (
          <div key={`stage-${s.id}`} className={`flex flex-col gap-1.5 rounded-lg border p-3 ${tone}`}>
            <div className="flex items-center gap-2">
              <Icon className={`h-3.5 w-3.5 ${iconTone}`} />
              <span className="text-[10px] uppercase tracking-wider text-[var(--color-fg-muted)]">Stage {idx + 1}</span>
            </div>
            <h4 className="text-sm font-medium text-[var(--color-fg)]">{s.label}</h4>
            <p className="text-[11px] leading-relaxed text-[var(--color-fg-muted)]">{s.sub}</p>
            <span className="mt-1 tabular text-[10px] text-[var(--color-fg-subtle)]">{s.detail}</span>
          </div>
        )
        if (idx < stages.length - 1) {
          return [
            stage,
            <div key={`arrow-${idx}`} className="hidden items-center justify-center text-[var(--color-fg-subtle)] lg:flex">
              <ArrowRight className="h-4 w-4" />
            </div>,
          ]
        }
        return [stage]
      })}
    </div>
  )
}

function JudgeStat({
  label,
  value,
  sub,
  tone,
}: {
  label: string
  value: string
  sub: string
  tone?: 'ok' | 'warn'
}) {
  const valCls =
    tone === 'warn' ? 'text-[var(--color-warning)]' : tone === 'ok' ? 'text-[var(--color-success)]' : 'text-[var(--color-fg)]'
  return (
    <div className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3">
      <div className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">{label}</div>
      <div className={`mt-0.5 tabular text-xl font-semibold ${valCls}`}>{value}</div>
      <p className="mt-0.5 text-[10px] text-[var(--color-fg-muted)]">{sub}</p>
    </div>
  )
}

function SetupStat({
  label,
  value,
  sub,
  tone,
}: {
  label: string
  value: string | number
  sub: string
  tone?: 'ok' | 'warn'
}) {
  const valCls =
    tone === 'warn' ? 'text-[var(--color-warning)]' : tone === 'ok' ? 'text-[var(--color-success)]' : 'text-[var(--color-fg)]'
  return (
    <div className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3">
      <div className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">{label}</div>
      <div className={`mt-0.5 tabular text-2xl font-semibold ${valCls}`}>{value}</div>
      <p className="mt-0.5 text-[10px] leading-tight text-[var(--color-fg-muted)]">{sub}</p>
    </div>
  )
}

function OutflowRow({ value, label, sub, tone }: { value: number; label: string; sub: string; tone?: 'ok' }) {
  return (
    <li className="flex items-center gap-3 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2.5">
      <span className={`tabular text-xl font-semibold ${tone === 'ok' ? 'text-[var(--color-success)]' : 'text-[var(--color-fg)]'}`}>
        {value}
      </span>
      <div>
        <div className="text-[11px] font-medium text-[var(--color-fg)]">{label}</div>
        <div className="text-[10px] text-[var(--color-fg-muted)]">{sub}</div>
      </div>
    </li>
  )
}

function ArrowDown() {
  return (
    <li className="flex justify-center text-[var(--color-fg-subtle)]">
      <ArrowRight className="h-4 w-4 rotate-90" />
    </li>
  )
}

function ProductionPromptPanel() {
  const prompt = langfuseCatalogue.masterJudgePrompt
  const messages = Array.isArray(prompt.prompt)
    ? (prompt.prompt as Array<{ role: string; content: string }>)
    : []

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
      <div className="space-y-3">
        {messages.map((m, idx) => (
          <details
            key={idx}
            className="group rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] open:bg-[var(--color-bg-elevated)]"
            open={idx === messages.length - 1}
          >
            <summary className="cursor-pointer list-none px-4 py-2 text-[11px] uppercase tracking-wider text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]">
              <span className="font-mono text-[var(--color-fg)]">{m.role}</span> ·{' '}
              {m.content.length.toLocaleString('en-IN')} chars · click to expand
            </summary>
            <pre className="overflow-x-auto whitespace-pre-wrap break-words border-t border-[var(--color-border)] px-4 py-3 text-[12px] leading-relaxed text-[var(--color-fg-muted)]">
              {m.content}
            </pre>
          </details>
        ))}
      </div>
      <ol className="space-y-2 text-[11px] leading-relaxed">
        <Bullet n={1}>
          <strong className="text-[var(--color-fg)]">Output contract</strong> (per the prompt's last block):
          <pre className="mt-1 rounded border border-[var(--color-border)] bg-[var(--color-bg)] p-2 text-[11px] leading-snug text-[var(--color-fg-muted)]">
{`{
  "academic_correctness_score": 0|1,
  "academic_issues": ["A1"…"A6"],
  "explanation_academic": "...",
  "experience_quality_score": 0|1,
  "experience_issues": ["B1"…"B6"],
  "explanation_experience": "...",
  "overall_band": "PASS"|"NEUTRAL"|"FAIL",
  "overall_score": 0.0|0.5|1.0
}`}
          </pre>
        </Bullet>
        <Bullet n={2}>
          <strong className="text-[var(--color-fg)]">Banding rule</strong>: academic=0 ⇒ FAIL; academic=1 + experience=1 ⇒ PASS; academic=1 + experience=0 ⇒ NEUTRAL. Same as the locked SME rubric.
        </Bullet>
        <Bullet n={3}>
          <strong className="text-[var(--color-fg)]">Inputs</strong>: <code>{`{{description}}`}</code>, <code>{`{{transcript}}`}</code>, <code>{`{{final_correct_sme_answer}}`}</code>, <code>{`{{ai_answer}}`}</code>. The judge tolerates missing IDEAL ANSWER + transcript and falls back to first-principles verification.
        </Bullet>
        <Bullet n={4}>
          <strong className="text-[var(--color-fg)]">A1–A6 / B1–B6</strong> map exactly onto the SME rubric's 5 axial × 17 tags (see Quality / RubricScoreboard).
        </Bullet>
        <Bullet n={5}>
          <strong className="text-[var(--color-fg)]">Why it's not firing on production</strong>: prompt is deployed (production label), but {langfuseCatalogue.evaluationRules.length} evaluation rule wires it to traces. Wiring one rule → judge column on the dashboard goes live.
        </Bullet>
      </ol>
    </div>
  )
}

function Bullet({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-2">
      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-bg-elevated)] tabular text-[9px] text-[var(--color-fg-muted)]">
        {n}
      </span>
      <span className="text-[var(--color-fg-muted)]">{children}</span>
    </li>
  )
}
