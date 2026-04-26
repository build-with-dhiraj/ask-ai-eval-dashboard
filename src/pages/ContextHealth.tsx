import { Card, CardBody, CardHeader } from '@/components/Card'
import { DataSourceBadge } from '@/components/DataSourceBadge'
import { LayerTag } from '@/components/LayerTag'
import { LinkedToolsStrip } from '@/components/LinkedToolsStrip'
import { PageHeader } from '@/components/PageHeader'
import { imageBuckets, missingImageAnalysis, sessionFunnelContract, transcriptPresence } from '@/data/source'

export function ContextHealth() {
  const m = missingImageAnalysis.value

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="Did Ask AI have the context needed to answer?"
          sub="Image, transcript, annotation, live/replay, and session context health. Raw image_url null is not the defect; this page explains the honest split."
          layer="quality"
        />
        <LinkedToolsStrip
          context="Context Health drill-out"
          links={[
            { id: 'metabase', label: 'Metabase · no image', href: 'https://metabase-raven-data.penpencil.co/', hint: 'No-image and after-class SQL' },
            { id: 'langfuse', label: 'Langfuse · traces', href: 'https://cloud.langfuse.com/project/cmkw7vxej0002ad0735cqhx09/traces', hint: 'Trace-level context metadata' },
            { id: 'slack', label: '#chakra-ai-product-ds', href: 'https://pwapp.slack.com/archives/C0A3G5S2XT', hint: 'No-image and classifier threads' },
          ]}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        <ContextMetric label="Real image defect rate" value={m.realDefectRate} source="NO_IMAGE_URL_ANALYSIS" />
        <ContextMetric label="Healthy live rows" value={`${m.healthyLiveRowsPct}%`} source="chunk_url present" />
        <ContextMetric label="Start-of-class share" value={`${m.startOfClassSharePct}%`} source="mobile mic timing" warn />
        <ContextMetric label="Post-class replay share" value={`${m.postClassReplaySharePct}%`} source="stale is_live flag" warn />
      </div>

      <Card>
        <CardHeader
          title="Three-bucket image read"
          hint="This is the honest interpretation: with image, image missing and needed, image missing but not needed."
          action={<DataSourceBadge provenance={imageBuckets.provenance} />}
        />
        <CardBody className="grid gap-3 md:grid-cols-3">
          <Bucket label="With image" value={`${imageBuckets.value.withImage.csat.toFixed(2)}% CSAT`} sub={`${imageBuckets.value.withImage.queries.toLocaleString()} queries`} />
          <Bucket label="Image missing · needed" value={imageBuckets.value.imageMissingNeeded.csat ? `${imageBuckets.value.imageMissingNeeded.csat.toFixed(2)}% CSAT` : 'blocked'} sub="Needs image-needed classifier" warn />
          <Bucket label="Image missing · not needed" value={`${imageBuckets.value.imageMissingNotNeeded.csat.toFixed(2)}% CSAT`} sub="Chitchat, product support, generic concepts" />
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Transcript grounding"
          hint="Transcript-present cohorts should be monitored as a grounding-quality signal."
          action={<DataSourceBadge provenance={transcriptPresence.provenance} />}
        />
        <CardBody>
          {transcriptPresence.value.length === 0 ? (
            <p className="text-sm text-[var(--color-fg-muted)]">Transcript presence query is pending. Paste `09_transcript_presence.json` to light this up.</p>
          ) : (
            <div className="grid gap-2">
              {transcriptPresence.value.map((row) => (
                <div key={`${row.doubt_source}-${row.model}-${row.transcript_present}`} className="flex items-center justify-between rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-sm">
                  <span className="font-mono text-[var(--color-fg)]">{row.doubt_source} · {row.model} · {row.transcript_present ? 'transcript' : 'no transcript'}</span>
                  <span className="tabular text-[var(--color-fg-muted)]">{row.csat_pct?.toFixed(2) ?? '—'}% CSAT · {row.queries.toLocaleString()} queries</span>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Session funnel contract"
          hint="These steps are instrumentation-required and must not be shown as real until FE/session events land."
          action={<DataSourceBadge provenance={sessionFunnelContract.provenance} />}
        />
        <CardBody className="grid gap-2 md:grid-cols-3 lg:grid-cols-4">
          {sessionFunnelContract.value.map((step, index) => (
            <div key={step} className="rounded-md border border-[var(--color-warning)]/30 bg-[var(--color-warning)]/5 px-3 py-2">
              <div className="text-[10px] uppercase tracking-wider text-[var(--color-warning)]">Step {index + 1}</div>
              <div className="mt-1 text-sm text-[var(--color-fg)]">{step}</div>
            </div>
          ))}
        </CardBody>
      </Card>
    </div>
  )
}

function ContextMetric({ label, value, source, warn = false }: { label: string; value: string; source: string; warn?: boolean }) {
  return (
    <Card>
      <CardBody>
        <div className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">{label}</div>
        <div className={`mt-1 text-2xl font-semibold ${warn ? 'text-[var(--color-warning)]' : 'text-[var(--color-success)]'}`}>{value}</div>
        <div className="mt-1 text-[11px] text-[var(--color-fg-muted)]">{source}</div>
      </CardBody>
    </Card>
  )
}

function Bucket({ label, value, sub, warn = false }: { label: string; value: string; sub: string; warn?: boolean }) {
  return (
    <div className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-[var(--color-fg)]">{label}</span>
        <LayerTag layer={warn ? 'engineering' : 'quality'} size="xs" />
      </div>
      <div className={`mt-2 text-xl font-semibold ${warn ? 'text-[var(--color-warning)]' : 'text-[var(--color-fg)]'}`}>{value}</div>
      <p className="mt-1 text-[11px] text-[var(--color-fg-muted)]">{sub}</p>
    </div>
  )
}
