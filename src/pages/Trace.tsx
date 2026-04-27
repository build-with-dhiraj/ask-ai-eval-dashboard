import { useMemo, useState } from 'react'
import { ExternalLink, Annoyed, AudioLines } from 'lucide-react'
import { Card, CardBody, CardHeader } from '@/components/Card'
import { LinkedToolsStrip } from '@/components/LinkedToolsStrip'
import { PageHeader } from '@/components/PageHeader'
import { DataSourceBadge } from '@/components/DataSourceBadge'
import { LayerTag } from '@/components/LayerTag'
import type { ExtractedTrace } from '@/data/source'
import { useSupabaseRecentLiveTraces, useSupabaseSnapshotMeta } from '@/data/supabaseSource'

export function Trace() {
  const recentLiveTraces = useSupabaseRecentLiveTraces()
  const snapshotMeta = useSupabaseSnapshotMeta()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [filter, setFilter] = useState('')

  const traces = useMemo(() => {
    const q = filter.trim().toLowerCase()
    if (!q) return recentLiveTraces.value
    return recentLiveTraces.value.filter(
      (t) =>
        t.queryText.toLowerCase().includes(q) ||
        t.user.toLowerCase().includes(q) ||
        (t.chapter ?? '').toLowerCase().includes(q) ||
        (t.subject ?? '').toLowerCase().includes(q),
    )
  }, [filter, recentLiveTraces.value])

  const selected = traces.find((t) => t.id === selectedId) ?? traces[0] ?? null

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="Trace forensics"
          sub="Live production traces — last 24h. Refreshed from Langfuse by Supabase cron."
        />
        <LinkedToolsStrip
          context="Trace drill-out"
          links={[
            {
              id: 'langfuse',
              label: 'Langfuse · all traces',
              href: 'https://cloud.langfuse.com/project/cmkw7vxej0002ad0735cqhx09/traces',
              hint: 'Full trace list with filters',
            },
            { id: 'metabase', label: 'Metabase · downvotes', href: 'https://metabase.pwapp.in/dashboard/ask-ai?tab=evals', hint: 'Downvote dump panel R' },
            { id: 'slack', label: '#chakra-ai-product-ds', href: 'https://pwapp.slack.com/archives/C08CHAKRA', hint: 'Trace discussions' },
          ]}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[420px_1fr]">
        {/* Trace list */}
        <Card>
          <CardHeader
            title={`${traces.length} live traces`}
            hint={`Snapshot: ${new Date(snapshotMeta.value.fetchedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}`}
            action={<DataSourceBadge provenance={recentLiveTraces.provenance} />}
          />
          <div className="border-b border-[var(--color-border)] px-3 py-2">
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="search query / user / chapter…"
              className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1.5 text-[12px] text-[var(--color-fg)] placeholder:text-[var(--color-fg-subtle)] focus:border-[var(--color-pw-indigo)] focus:outline-none"
            />
          </div>
          <div className="max-h-[640px] divide-y divide-[var(--color-border)] overflow-y-auto">
            {traces.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-[var(--color-fg-subtle)]">No traces match.</div>
            ) : (
              traces.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setSelectedId(t.id)}
                  className={`group block w-full px-4 py-3 text-left transition-colors ${
                    t.id === selected?.id
                      ? 'bg-[var(--color-bg-card-hover)]'
                      : 'hover:bg-[var(--color-bg-card-hover)]/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
                      <span className="tabular">{new Date(t.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                      {t.doubtSource && <span>· {t.doubtSource}</span>}
                      {t.isLive && <span>· LIVE</span>}
                    </div>
                    <div className="flex items-center gap-1">
                      {t.isAnnotated && <Annoyed className="h-3 w-3 text-[var(--color-warning)]" />}
                      {t.isAudioEnabled && <AudioLines className="h-3 w-3 text-[var(--color-fg-subtle)]" />}
                    </div>
                  </div>
                  <div className="mt-1 line-clamp-2 text-[12px] text-[var(--color-fg)]" title={t.queryText}>
                    {t.queryText || '(no text)'}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-[10px] text-[var(--color-fg-muted)]">
                    <span className="truncate">{t.user}</span>
                    {t.chapter && <span className="truncate">· {t.chapter}</span>}
                  </div>
                </button>
              ))
            )}
          </div>
        </Card>

        {/* Detail */}
        {selected ? <TraceDetail t={selected} /> : <Card><CardBody>Select a trace.</CardBody></Card>}
      </div>
    </div>
  )
}

function TraceDetail({ t }: { t: ExtractedTrace }) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="Query"
          hint={`Trace ${t.id}`}
          action={
            <div className="flex items-center gap-2">
              <LayerTag layer="quality" />
              <a
                href={`https://cloud.langfuse.com/project/cmkw7vxej0002ad0735cqhx09/traces/${t.id}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-2 py-0.5 text-[10px] uppercase tracking-wider text-[var(--color-fg-muted)] hover:text-[var(--color-fg)]"
              >
                Open in Langfuse <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          }
        />
        <CardBody>
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--color-fg)]">
            {t.queryText || <span className="text-[var(--color-fg-subtle)]">(empty)</span>}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px]">
            {t.classes && <Pill label="class" value={String(t.classes)} />}
            {t.exam && <Pill label="exam" value={t.exam} />}
            {t.subject && <Pill label="subject" value={t.subject} />}
            {t.chapter && <Pill label="chapter" value={t.chapter} />}
            {t.feature && <Pill label="lang" value={t.feature} />}
            {t.clientType && <Pill label="client" value={t.clientType} />}
            {t.appVersion && <Pill label="v" value={t.appVersion} />}
          </div>
        </CardBody>
      </Card>

      <div className="grid gap-3 md:grid-cols-2">
        <Card>
          <CardHeader title="Trace metadata" hint="Doubt source · live status · annotation · audio" />
          <CardBody className="space-y-2 text-[12px]">
            <KV label="doubt_source" value={t.doubtSource ?? '—'} />
            <KV label="is_live" value={t.isLive === null ? '—' : t.isLive ? 'true' : 'false'} />
            <KV
              label="is_annotated"
              value={t.isAnnotated === null ? '—' : t.isAnnotated ? 'true' : 'false'}
              icon={t.isAnnotated ? <Annoyed className="h-3 w-3 text-[var(--color-warning)]" /> : undefined}
            />
            <KV
              label="isAudioEnabled"
              value={t.isAudioEnabled === null ? '—' : t.isAudioEnabled ? 'true' : 'false'}
              icon={t.isAudioEnabled ? <AudioLines className="h-3 w-3 text-[var(--color-fg-muted)]" /> : undefined}
            />
            <KV label="session_id" value={t.sessionId ?? '—'} mono />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Trace scores" hint={t.scores.length === 0 ? 'No scores written for this trace yet.' : `${t.scores.length} score(s)`} />
          <CardBody>
            {t.scores.length === 0 ? (
              <p className="text-[11px] leading-relaxed text-[var(--color-fg-subtle)]">
                Likely because no Langfuse evaluation rule fires the Master Judge on production.
                The CSAT score (when student rates) is on the same trace_id but as a child observation
                — see Production Eval page for the full picture.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {t.scores.map((s, i) => (
                  <li
                    key={i}
                    className="flex items-center justify-between gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-[12px]"
                  >
                    <span className="font-mono text-[var(--color-fg-muted)]">{s.name}</span>
                    <span className="tabular text-[var(--color-fg)]">
                      {String(s.value)} {s.dataType && <span className="text-[var(--color-fg-subtle)] text-[10px]">({s.dataType})</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader title="Tags" hint="Trace tags — useful for filtering rule-fired traces in v1.5" />
        <CardBody>
          {t.tags.length === 0 ? (
            <p className="text-[11px] text-[var(--color-fg-subtle)]">No tags on this trace.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {t.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center rounded border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-2 py-0.5 font-mono text-[11px] text-[var(--color-fg-muted)]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  )
}

function Pill({ label, value }: { label: string; value: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-1.5 py-0.5 tabular text-[var(--color-fg-muted)]">
      <span className="uppercase tracking-wider text-[var(--color-fg-subtle)]">{label}</span>
      <span className="text-[var(--color-fg)]">{value}</span>
    </span>
  )
}

function KV({ label, value, mono = false, icon }: { label: string; value: string; mono?: boolean; icon?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-1.5">
      <span className="font-mono text-[11px] text-[var(--color-fg-muted)]">{label}</span>
      <span className={`flex items-center gap-1 text-[12px] ${mono ? 'font-mono' : ''} text-[var(--color-fg)]`}>
        {icon}
        {value}
      </span>
    </div>
  )
}
