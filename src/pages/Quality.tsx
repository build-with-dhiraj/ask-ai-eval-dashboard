import { Card, CardBody, CardHeader } from '@/components/Card'
import { TrendChart } from '@/components/TrendChart'
import { RubricScoreboard } from '@/components/RubricScoreboard'
import { OfflineVsProductionScatter } from '@/components/OfflineVsProductionScatter'
import { LinkedToolsStrip } from '@/components/LinkedToolsStrip'
import { PageHeader } from '@/components/PageHeader'
import { RuleBadge } from '@/components/RuleBadge'
import { LayerTag } from '@/components/LayerTag'
import { DataSourceBadge } from '@/components/DataSourceBadge'
import {
  chapterHotspots,
  datasetRunsTable,
  imageBuckets,
  judgeRuns,
  judgeRunsProvenance,
  offlineVsProductionProvenance,
  rubric,
} from '@/data/source'
import { useSupabaseDailyTrend } from '@/data/supabaseSource'
import { fmtCompact, fmtPct } from '@/lib/utils'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'

export function Quality() {
  const dailyTrend = useSupabaseDailyTrend()
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="Was the answer actually good?"
          sub="The locked SME rubric is the spine. Three-bucket CSAT, judge × SME, golden-vs-prod gap, and per-chapter heat."
          layer="quality"
        />
        <LinkedToolsStrip
          context="Quality drill-out"
          links={[
            { id: 'langfuse', label: 'Langfuse · scores', href: 'https://cloud.langfuse.com/project/cmkw7vxej0002ad0735cqhx09/scores', hint: 'CSAT + Master Judge scores' },
            { id: 'metabase', label: 'Metabase · Evals tab', href: 'https://metabase.pwapp.in/dashboard/ask-ai?tab=evals', hint: 'Production CSAT panels' },
            { id: 'slack', label: '#chakra-ai-product-ds', href: 'https://pwapp.slack.com/archives/C08CHAKRA', hint: 'Quality alerts' },
          ]}
        />
      </div>

      {/* Three-bucket CSAT */}
      <Card>
        <CardHeader
          title="Three-bucket CSAT (image-needed split)"
          hint="Naresh's ask. The 1% missing-image headline collapses to ~0.14% real defect once you split out queries that didn't need an image."
          action={
            <div className="flex items-center gap-2">
              <DataSourceBadge provenance={imageBuckets.provenance} />
              <LayerTag layer="quality" />
            </div>
          }
        />
        <CardBody className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <BucketTile
            label="With image"
            tone="green"
            queries={imageBuckets.value.withImage.queries}
            csat={imageBuckets.value.withImage.csat}
            rated={imageBuckets.value.withImage.ratedQueries}
            hint={imageBuckets.value.withImage.hint}
          />
          <BucketTile
            label="Image needed · missing"
            tone="red"
            queries={imageBuckets.value.imageMissingNeeded.queries}
            csat={imageBuckets.value.imageMissingNeeded.csat}
            rated={imageBuckets.value.imageMissingNeeded.ratedQueries}
            hint={imageBuckets.value.imageMissingNeeded.hint}
            blocked
          />
          <BucketTile
            label="Image not needed · missing"
            tone="green"
            queries={imageBuckets.value.imageMissingNotNeeded.queries}
            csat={imageBuckets.value.imageMissingNotNeeded.csat}
            rated={imageBuckets.value.imageMissingNotNeeded.ratedQueries}
            hint={imageBuckets.value.imageMissingNotNeeded.hint}
          />
        </CardBody>
      </Card>

      {/* Rubric scoreboard — the spine */}
      <Card>
        <CardHeader
          title="SME rubric scoreboard"
          hint="Locked spine: 5 axial × 17 tags × 3 bands (PASS / NEUTRAL / FAIL). Used by SMEs in audit and Master Judge in production."
          action={
            <div className="flex items-center gap-2">
              <DataSourceBadge provenance={rubric.provenance} />
              <RuleBadge ruleId="rule-rubric-tag-spike" label="tag spike" />
              <span className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
                Source · Master Judge v7
              </span>
            </div>
          }
        />
        <RubricScoreboard />
      </Card>

      {/* Judge × CSAT × SME + NOT_JUDGABLE */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Judge × CSAT × SME (per chapter)"
            hint="Where the three signals diverge is where the real product question lives. CSAT live from Trino paste; Judge + SME pending."
            action={
              <div className="flex items-center gap-2">
                <DataSourceBadge provenance={chapterHotspots.provenance} />
                <RuleBadge ruleId="rule-judge-sme-agreement" label="agreement" />
              </div>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-left text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
                  <th className="px-5 py-3 font-medium">Chapter</th>
                  <th className="px-2 py-3 font-medium">Subject</th>
                  <th className="px-2 py-3 font-medium text-right">Ratings</th>
                  <th className="px-2 py-3 font-medium text-right">CSAT</th>
                  <th className="px-2 py-3 font-medium text-right">Judge</th>
                  <th className="px-2 py-3 font-medium text-right">SME</th>
                  <th className="px-5 py-3 font-medium text-right">Trend</th>
                </tr>
              </thead>
              <tbody>
                {chapterHotspots.value
                  .slice()
                  .sort((a, b) => Math.abs((b.smePass ?? 0) - (b.judgePass ?? 0)) - Math.abs((a.smePass ?? 0) - (a.judgePass ?? 0)))
                  .slice(0, 15)
                  .map((row) => {
                    const TrendIcon = row.trend === 'up' ? ArrowUpRight : row.trend === 'down' ? ArrowDownRight : Minus
                    const trendCls =
                      row.trend === 'up' ? 'text-[var(--color-success)]' : row.trend === 'down' ? 'text-[var(--color-danger)]' : 'text-[var(--color-fg-subtle)]'
                    return (
                      <tr
                        key={`${row.subject}-${row.chapter}`}
                        className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-bg-card-hover)] transition-colors"
                      >
                        <td className="px-5 py-3 text-[var(--color-fg)]">{row.chapter}</td>
                        <td className="px-2 py-3 text-[var(--color-fg-muted)]">{row.subject}</td>
                        <td className="px-2 py-3 text-right tabular text-[var(--color-fg-muted)]">{fmtCompact(row.ratings)}</td>
                        <td className="px-2 py-3 text-right tabular text-[var(--color-fg)]">{fmtPct(row.csat)}</td>
                        <td className="px-2 py-3 text-right tabular text-[var(--color-fg-muted)]">
                          {row.judgePass !== undefined ? fmtPct(row.judgePass) : '—'}
                        </td>
                        <td className="px-2 py-3 text-right tabular text-[var(--color-fg-muted)]">
                          {row.smePass !== undefined ? fmtPct(row.smePass) : '—'}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <TrendIcon className={`ml-auto h-3.5 w-3.5 ${trendCls}`} />
                        </td>
                      </tr>
                    )
                  })}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Judge accuracy (offline runs)"
            hint="Real numbers from sdk-experiment dataset runs (90d). The same Master Judge v7 prompt running on the golden datasets."
            action={
              <div className="flex items-center gap-2">
                <DataSourceBadge provenance={judgeRunsProvenance} />
                <RuleBadge ruleId="rule-not-judgable" label="threshold" />
              </div>
            }
          />
          <CardBody>
            <div className="grid grid-cols-2 gap-3">
              <Stat
                label="Final score (avg)"
                value={(judgeRuns.scores.finalScore?.avg_value ?? 0).toFixed(2)}
                sub={`${(judgeRuns.scores.finalScore?.count_count ?? '0').toLocaleString()} eval items, scale 0–1`}
                tone="ok"
              />
              <Stat
                label="Academic correctness"
                value={`${((judgeRuns.scores.academicCorrectness?.avg_value ?? 0) * 100).toFixed(0)}%`}
                sub={`Pass rate · ${(judgeRuns.scores.academicCorrectness?.count_count ?? '0')} items`}
                tone={(judgeRuns.scores.academicCorrectness?.avg_value ?? 0) >= 0.8 ? 'ok' : 'warn'}
              />
              <Stat
                label="Experience quality"
                value={`${((judgeRuns.scores.experienceQuality?.avg_value ?? 0) * 100).toFixed(0)}%`}
                sub="Pass rate. Below academic = formatting / verbosity bites"
                tone={(judgeRuns.scores.experienceQuality?.avg_value ?? 0) >= 0.8 ? 'ok' : 'warn'}
              />
              <Stat
                label="Judge–SME band match"
                value={`${((judgeRuns.scores.bandMatchSme?.avg_value ?? 0) * 100).toFixed(0)}%`}
                sub={`${judgeRuns.scores.bandMatchSme?.count_count ?? '0'} dual-rated items. Target ≥ 85%.`}
                tone={
                  (judgeRuns.scores.bandMatchSme?.avg_value ?? 0) >= 0.85
                    ? 'ok'
                    : (judgeRuns.scores.bandMatchSme?.avg_value ?? 0) >= 0.7
                      ? undefined
                      : 'warn'
                }
              />
              <Stat
                label="Confusion · TP / FN"
                value={`${judgeRuns.confusion.TP} / ${judgeRuns.confusion.FN}`}
                sub={`Precision ${((judgeRuns.confusion.precision ?? 0) * 100).toFixed(1)}% · Recall ${((judgeRuns.confusion.recall ?? 0) * 100).toFixed(1)}%`}
                tone="ok"
              />
              <Stat
                label="Judge errors"
                value={String(judgeRuns.judgeErrors)}
                sub="Azure SDK attribute errors (judge crashed). Fix-it list."
                tone={judgeRuns.judgeErrors > 0 ? 'warn' : 'ok'}
              />
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-[var(--color-fg-subtle)]">
              Computed live from {judgeRuns.bands.total.toLocaleString()} judge verdicts ({judgeRuns.bands.PASS} PASS / {judgeRuns.bands.NEUTRAL} NEUTRAL / {judgeRuns.bands.FAIL} FAIL).
              Once a Langfuse evaluation rule fires the same Master Judge on production traces, this card pivots to live production numbers.
            </p>
          </CardBody>
        </Card>
      </div>

      {/* Offline vs production gap */}
      <Card>
        <CardHeader
          title="Offline (golden) vs production CSAT"
          hint="The 95→60 silent-fail detector. Bottom-right of the diagonal = passes offline, fails in production."
          action={
            <div className="flex items-center gap-2">
              <DataSourceBadge provenance={offlineVsProductionProvenance} />
              <RuleBadge ruleId="rule-offline-prod-gap" label="gap > 15pp" />
            </div>
          }
        />
        <CardBody>
          <OfflineVsProductionScatter />
        </CardBody>
      </Card>

      {/* Real dataset runs ledger */}
      <Card>
        <CardHeader
          title="Dataset runs (the offline pipeline that's actually running)"
          hint="Every Master Judge / 5D rubric run on the 8 golden datasets. This is your true offline regression history."
          action={<DataSourceBadge provenance={datasetRunsTable.provenance} />}
        />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] text-left text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
                <th className="px-5 py-3 font-medium">Dataset</th>
                <th className="px-2 py-3 font-medium">Run name</th>
                <th className="px-2 py-3 font-medium">Judge</th>
                <th className="px-2 py-3 font-medium">Answer model</th>
                <th className="px-2 py-3 font-medium text-right">Items</th>
                <th className="px-5 py-3 font-medium text-right">Created</th>
              </tr>
            </thead>
            <tbody>
              {datasetRunsTable.value.map((r) => (
                <tr
                  key={r.id}
                  className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-bg-card-hover)] transition-colors"
                >
                  <td className="px-5 py-3 font-mono text-[11px] text-[var(--color-fg-muted)]">{r.datasetName}</td>
                  <td className="px-2 py-3 font-mono text-[12px] text-[var(--color-fg)]">{r.name}</td>
                  <td className="px-2 py-3 text-[var(--color-fg-muted)]">{r.judge ?? '—'}</td>
                  <td className="px-2 py-3 text-[var(--color-fg-muted)]">{r.answerModel ?? '—'}</td>
                  <td className="px-2 py-3 text-right tabular text-[var(--color-fg-muted)]">
                    {r.upvotes !== null && r.downvotes !== null ? `${r.upvotes + r.downvotes}` : '—'}
                  </td>
                  <td className="px-5 py-3 text-right tabular text-[10px] text-[var(--color-fg-subtle)]">
                    {r.createdAt.slice(0, 10)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Chapter heatmap */}
      <Card>
        <CardHeader
          title="Chapter heatmap"
          hint="Subject × chapter, colour = pass-rate. Once Metabase paste 02 is in, this lights up with real chapter rows."
          action={
            <div className="flex items-center gap-2">
              <DataSourceBadge provenance={chapterHotspots.provenance} />
              <RuleBadge ruleId="rule-csat-academic" label="chapter floor" />
            </div>
          }
        />
        <CardBody>
          <ChapterHeatmap rows={chapterHotspots.value} />
        </CardBody>
      </Card>

      {/* CSAT trend with judge overlay */}
      <Card>
        <CardHeader
          title="Quality trend (last 30 days)"
          hint="CSAT (live, Langfuse) overlaid with Master Judge Academic Pass and Experience Pass (mock until eval rule fires)."
          action={
            <div className="flex items-center gap-2">
              <DataSourceBadge provenance={dailyTrend.provenance} />
              <RuleBadge ruleId="rule-csat-academic" label="csat floor" />
            </div>
          }
        />
        <CardBody>
          <TrendChart
            data={dailyTrend.value}
            yDomain={[80, 96]}
            yFormatter={(v) => `${v.toFixed(0)}%`}
            series={[
              { key: 'csat', label: 'CSAT', color: 'oklch(0.65 0.19 280)' },
              { key: 'judgeAcademicPass', label: 'Judge: Academic Pass', color: 'oklch(0.72 0.18 145)', dashed: true },
              { key: 'judgeExperiencePass', label: 'Judge: Experience Pass', color: 'oklch(0.78 0.15 78)', dashed: true },
            ]}
          />
        </CardBody>
      </Card>
    </div>
  )
}

function BucketTile({
  label,
  tone,
  queries,
  csat,
  rated,
  hint,
  blocked = false,
}: {
  label: string
  tone: 'green' | 'yellow' | 'red'
  queries: number
  csat: number
  rated: number
  hint?: string
  blocked?: boolean
}) {
  const toneCls =
    tone === 'red'
      ? 'border-[var(--color-danger)]/30 bg-[var(--color-danger)]/5'
      : tone === 'yellow'
        ? 'border-[var(--color-warning)]/30 bg-[var(--color-warning)]/5'
        : 'border-[var(--color-success)]/20 bg-[var(--color-success)]/5'
  const csatCls =
    tone === 'red' ? 'text-[var(--color-danger)]' : tone === 'yellow' ? 'text-[var(--color-warning)]' : 'text-[var(--color-fg)]'
  return (
    <div className={`flex flex-col gap-2 rounded-lg border p-4 ${toneCls}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wide text-[var(--color-fg-muted)]">{label}</span>
        {blocked && (
          <span className="rounded border border-[var(--color-warning)]/30 bg-[var(--color-warning)]/10 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-[var(--color-warning)]">
            blocked on classifier
          </span>
        )}
      </div>
      <div className="flex items-baseline gap-3">
        <span className={`tabular text-3xl font-semibold tracking-tight ${csatCls}`}>{csat ? fmtPct(csat) : '—'}</span>
        <span className="tabular text-[11px] text-[var(--color-fg-subtle)]">CSAT</span>
      </div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px]">
        <dt className="text-[var(--color-fg-subtle)]">Queries</dt>
        <dd className="text-right tabular text-[var(--color-fg-muted)]">{fmtCompact(queries)}</dd>
        <dt className="text-[var(--color-fg-subtle)]">Rated</dt>
        <dd className="text-right tabular text-[var(--color-fg-muted)]">{fmtCompact(rated)}</dd>
      </dl>
      {hint && <p className="text-[11px] leading-relaxed text-[var(--color-fg-subtle)]">{hint}</p>}
    </div>
  )
}

function Stat({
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

type ChapterRowLike = {
  subject: string
  chapter: string
  ratings: number
  csat: number
  judgePass?: number
  smePass?: number
}

function ChapterHeatmap({ rows }: { rows: ChapterRowLike[] }) {
  const subjects = Array.from(new Set(rows.map((c) => c.subject)))
  return (
    <div className="grid gap-2">
      {subjects.map((sub) => {
        const subjectRows = rows.filter((c) => c.subject === sub)
        return (
          <div key={sub} className="flex items-center gap-3">
            <div
              className="w-32 shrink-0 truncate text-[11px] uppercase tracking-wider text-[var(--color-fg-muted)]"
              title={sub}
            >
              {sub}
            </div>
            <div className="flex flex-1 flex-wrap gap-1.5">
              {subjectRows.map((r) => (
                <HeatCell key={r.chapter} chapter={r.chapter} csat={r.csat} ratings={r.ratings} judgePass={r.judgePass} smePass={r.smePass} />
              ))}
            </div>
          </div>
        )
      })}
      <div className="mt-1 flex items-center gap-3 text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
        <span>Cell colour</span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2 w-4 rounded-sm" style={{ background: heatColor(96) }} /> ≥ 95
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2 w-4 rounded-sm" style={{ background: heatColor(92) }} /> 90 – 95
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2 w-4 rounded-sm" style={{ background: heatColor(88) }} /> 85 – 90
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2 w-4 rounded-sm" style={{ background: heatColor(82) }} /> &lt; 85
        </span>
      </div>
    </div>
  )
}

function HeatCell({
  chapter,
  csat,
  ratings,
  judgePass,
  smePass,
}: {
  chapter: string
  csat: number
  ratings: number
  judgePass?: number
  smePass?: number
}) {
  const bg = heatColor(csat)
  return (
    <div
      title={`${chapter}\nCSAT ${csat.toFixed(1)}% · Judge ${judgePass?.toFixed(1) ?? '—'}% · SME ${smePass?.toFixed(1) ?? '—'}%\nRatings ${ratings}`}
      className="flex w-32 flex-col gap-0.5 rounded-md border border-[var(--color-border)] px-2 py-1.5"
      style={{ background: bg }}
    >
      <span className="truncate text-[11px] font-medium text-[var(--color-fg)]">{chapter}</span>
      <span className="tabular text-[10px] text-[var(--color-fg-muted)]">
        {csat.toFixed(1)}% · {fmtCompact(ratings)}
      </span>
    </div>
  )
}

function heatColor(csat: number): string {
  if (csat >= 95) return 'oklch(0.72 0.18 145 / 0.30)'
  if (csat >= 90) return 'oklch(0.72 0.18 145 / 0.15)'
  if (csat >= 85) return 'oklch(0.78 0.15 78 / 0.20)'
  return 'oklch(0.65 0.22 25 / 0.22)'
}
