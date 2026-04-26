import { useRef, useState } from 'react'
import { FileUp, MessageSquareText } from 'lucide-react'
import { Card, CardBody, CardHeader } from '@/components/Card'
import { DataSourceBadge } from '@/components/DataSourceBadge'
import { LayerTag } from '@/components/LayerTag'
import { LinkedToolsStrip } from '@/components/LinkedToolsStrip'
import { PageHeader } from '@/components/PageHeader'
import { useSupabaseStudentVoice } from '@/data/supabaseSource'

export function StudentVoice() {
  const studentVoiceThemes = useSupabaseStudentVoice()
  const inputRef = useRef<HTMLInputElement>(null)
  const [selectedCsv, setSelectedCsv] = useState<string | null>(null)

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="What are students telling us?"
          sub="Upload research CSVs, connect interview themes to dashboard metrics, and keep qualitative insight tied to owner actions."
          layer="research"
        />
        <LinkedToolsStrip
          context="Student Voice drill-out"
          links={[
            { id: 'metabase', label: 'Metabase · feedback', href: 'https://metabase-raven-data.penpencil.co/', hint: 'Free-text feedback mining' },
            { id: 'slack', label: '#students-voice-dashboard', href: 'https://pwapp.slack.com/archives/C093T2PP5QX', hint: 'Research operations' },
            { id: 'langfuse', label: 'Langfuse · traces', href: 'https://cloud.langfuse.com/project/cmkw7vxej0002ad0735cqhx09/traces', hint: 'Trace examples for quotes' },
          ]}
        />
      </div>

      <Card>
        <CardHeader
          title="Upload User Research CSV"
          hint="CSV-only upload control. Upload analysis can be implemented separately; this CTA already opens the OS file picker and restricts selectable files to CSV."
          action={<DataSourceBadge provenance={studentVoiceThemes.provenance} />}
        />
        <CardBody>
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={inputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(event) => setSelectedCsv(event.target.files?.[0]?.name ?? null)}
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--color-fg)] transition-colors hover:bg-[var(--color-bg-card-hover)]"
            >
              <FileUp className="h-3.5 w-3.5" />
              Upload User Research CSV
            </button>
            {selectedCsv ? (
              <span className="text-xs text-[var(--color-success)]">Selected: {selectedCsv}</span>
            ) : (
              <span className="text-xs text-[var(--color-fg-muted)]">No CSV selected yet.</span>
            )}
          </div>
          <div className="mt-4 grid gap-2 text-xs md:grid-cols-3">
            <SchemaChip label="Required" value="research_id, interview_date, quote" />
            <SchemaChip label="Sentiment" value="trust, reliability, quality, annotation" />
            <SchemaChip label="Action" value="theme_tags, linked_metric, owner, status" />
          </div>
        </CardBody>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        {studentVoiceThemes.value.map((theme) => (
          <Card key={theme.id}>
            <CardHeader
              title={theme.theme}
              hint={`${theme.cohort} · ${theme.sentiment}`}
              action={<LayerTag layer="research" size="xs" />}
            />
            <CardBody>
              <div className="flex gap-3">
                <MessageSquareText className="mt-0.5 h-4 w-4 flex-shrink-0 text-[oklch(0.82_0.10_315)]" />
                <blockquote className="text-sm leading-relaxed text-[var(--color-fg)]">“{theme.quote}”</blockquote>
              </div>
              <div className="mt-4 grid gap-2 text-xs md:grid-cols-3">
                <KV label="Linked metric" value={theme.linkedMetric} />
                <KV label="Owner" value={theme.owner} />
                <KV label="Status" value={theme.status} />
              </div>
            </CardBody>
          </Card>
        ))}
      </div>
    </div>
  )
}

function SchemaChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">{label}</div>
      <div className="mt-1 font-mono text-[11px] text-[var(--color-fg-muted)]">{value}</div>
    </div>
  )
}

function KV({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">{label}</div>
      <div className="mt-1 text-[11px] text-[var(--color-fg-muted)]">{value}</div>
    </div>
  )
}
