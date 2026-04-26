import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import type { RubricAxial, RubricBand, RubricTag } from '@/data/mockData'
import { rubric } from '@/data/source'
import { Sparkline } from './Sparkline'
import { cn } from '@/lib/utils'

const bandTone: Record<RubricBand, string> = {
  PASS: 'text-[var(--color-success)] bg-[var(--color-success)]/10 border-[var(--color-success)]/30',
  NEUTRAL: 'text-[var(--color-warning)] bg-[var(--color-warning)]/10 border-[var(--color-warning)]/30',
  FAIL: 'text-[var(--color-danger)] bg-[var(--color-danger)]/10 border-[var(--color-danger)]/30',
}

const axialAccent: Record<RubricAxial, string> = {
  'Academic Correctness': 'oklch(0.65 0.22 25)',
  'Intent Binding': 'oklch(0.72 0.07 230)',
  'Presentation & Formatting': 'oklch(0.78 0.15 78)',
  'Pedagogical Fit': 'oklch(0.65 0.19 280)',
  'Look & Feel': 'oklch(0.72 0.18 145)',
}

export function RubricScoreboard() {
  return (
    <div className="overflow-hidden">
      <div className="border-b border-[var(--color-border)] px-5 py-3 text-[11px] text-[var(--color-fg-muted)]">
        The locked SME rubric. 5 axial categories · 17 issue tags · 3 bands.
        Counts are last-7d Master Judge fires. Same schema is used by SMEs in audit.
        FAIL = academic incorrect (any experience). NEUTRAL = academic correct + experience flags. PASS = both correct.
      </div>
      {rubric.value.axials.map((ax) => (
        <AxialSection key={ax} axial={ax} tags={rubric.value.breakdown.filter((t) => t.axial === ax)} />
      ))}
    </div>
  )
}

function AxialSection({ axial, tags }: { axial: RubricAxial; tags: RubricTag[] }) {
  const total = tags.reduce((s, t) => s + t.count7d, 0)
  const baseTotal = tags.reduce((s, t) => s + t.baseline7d, 0)
  const delta = total - baseTotal
  return (
    <div className="border-b border-[var(--color-border)] last:border-b-0">
      <div className="flex items-center justify-between gap-3 px-5 py-3">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 rounded-full" style={{ background: axialAccent[axial] }} />
          <h4 className="text-sm font-medium text-[var(--color-fg)]">{axial}</h4>
          <span className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
            {tags[0]?.bucket} · {tags.length} {tags.length === 1 ? 'tag' : 'tags'}
          </span>
        </div>
        <div className="flex items-center gap-3 text-[11px]">
          <span className="tabular text-[var(--color-fg-muted)]">{total} fires / 7d</span>
          <span
            className={cn(
              'inline-flex items-center gap-0.5 tabular',
              delta > 0 ? 'text-[var(--color-danger)]' : delta < 0 ? 'text-[var(--color-success)]' : 'text-[var(--color-fg-subtle)]',
            )}
          >
            {delta > 0 ? <ArrowUpRight className="h-3 w-3" /> : delta < 0 ? <ArrowDownRight className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
            {delta > 0 ? '+' : ''}
            {delta}
          </span>
        </div>
      </div>
      <div className="grid grid-cols-1 divide-y divide-[var(--color-border)] md:grid-cols-2 md:divide-x md:divide-y-0 lg:grid-cols-3">
        {tags.map((t, i) => (
          <TagRow
            key={t.code}
            tag={t}
            accent={axialAccent[axial]}
            borderClass={cn(
              i >= 1 && 'md:border-l md:border-[var(--color-border)]',
              i >= 2 && 'lg:border-l lg:border-[var(--color-border)]',
            )}
          />
        ))}
      </div>
    </div>
  )
}

function TagRow({ tag, accent, borderClass }: { tag: RubricTag; accent: string; borderClass?: string }) {
  const TrendIcon = tag.trend === 'up' ? ArrowUpRight : tag.trend === 'down' ? ArrowDownRight : Minus
  const trendColor =
    tag.trend === 'up' ? 'text-[var(--color-danger)]' : tag.trend === 'down' ? 'text-[var(--color-success)]' : 'text-[var(--color-fg-subtle)]'
  const sparkData = mockSparkline(tag)

  return (
    <div className={cn('px-5 py-3', borderClass)}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <code className="rounded border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-1.5 py-0.5 text-[10px] font-mono tabular text-[var(--color-fg-muted)]">
              {tag.code}
            </code>
            <span className="truncate text-sm font-medium text-[var(--color-fg)]" title={tag.name}>
              {tag.name}
            </span>
          </div>
          <p className="mt-1 line-clamp-2 text-[11px] text-[var(--color-fg-subtle)]" title={tag.prompt}>
            {tag.prompt}
          </p>
        </div>
        <span
          className={cn(
            'inline-flex items-center rounded-full border px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide',
            bandTone[tag.band],
          )}
        >
          {tag.band}
        </span>
      </div>
      <div className="mt-2 flex items-center gap-3">
        <div className="tabular text-base font-semibold text-[var(--color-fg)]">{tag.count7d}</div>
        <span className={cn('inline-flex items-center gap-0.5 text-[11px] tabular', trendColor)}>
          <TrendIcon className="h-3 w-3" />
          {Math.abs(tag.count7d - tag.baseline7d)}
        </span>
        <div className="ml-auto w-24">
          <Sparkline data={sparkData} color={accent} height={22} />
        </div>
      </div>
    </div>
  )
}

function mockSparkline(tag: RubricTag): number[] {
  const out: number[] = []
  const trendPerStep = (tag.count7d - tag.baseline7d) / 7
  let val = tag.baseline7d / 7
  for (let i = 0; i < 14; i++) {
    const noise = (Math.random() - 0.5) * Math.max(2, val * 0.25)
    val = Math.max(0, val + trendPerStep / 2 + noise)
    out.push(val)
  }
  return out
}
