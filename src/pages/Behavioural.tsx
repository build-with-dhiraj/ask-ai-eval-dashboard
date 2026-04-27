import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { FileUp } from 'lucide-react'
import { Card, CardBody, CardHeader } from '@/components/Card'
import { TrendChart } from '@/components/TrendChart'
import { BehaviouralSignalCard } from '@/components/BehaviouralSignalCard'
import { LinkedToolsStrip } from '@/components/LinkedToolsStrip'
import { PageHeader } from '@/components/PageHeader'
import { AnomalyRow } from '@/components/Anomaly'
import { LayerTag } from '@/components/LayerTag'
import { DataSourceBadge } from '@/components/DataSourceBadge'
import {
  anomalies,
  behaviouralSignals,
  missingImageAnalysis,
  promptTrainingFeedback,
  promptTrainingProvenance,
} from '@/data/source'
import { useSupabaseDailyTrend } from '@/data/supabaseSource'

export function Behavioural() {
  const dailyTrend = useSupabaseDailyTrend()
  const behAnomalies = anomalies.filter((a) => a.layer === 'behavioural')
  const researchInput = useRef<HTMLInputElement>(null)
  const [researchFile, setResearchFile] = useState<string | null>(null)

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title="What did students actually do, beyond CSAT?"
          sub="Five behavioural signals — silent dissatisfaction proxies that fire even when the student doesn't downvote. Each links to a rubric tag."
          layer="behavioural"
        />
        <LinkedToolsStrip
          context="Behavioural drill-out"
          links={[
            { id: 'metabase', label: 'Metabase · Funnel', href: 'https://metabase.pwapp.in/dashboard/ask-ai?tab=funnel', hint: 'GA4 / Mixpanel events' },
            { id: 'langfuse', label: 'Langfuse · sessions', href: 'https://cloud.langfuse.com/project/cmkw7vxej0002ad0735cqhx09/sessions', hint: 'Multi-turn flow' },
            { id: 'slack', label: '#chakra-ai-product-ds', href: 'https://pwapp.slack.com/archives/C08CHAKRA', hint: 'Behavioural alerts' },
          ]}
        />
      </div>

      <Card>
        <CardHeader
          title="Student journey entry points"
          hint="Behavioural metrics split into backend-derived signals we can light up now and instrumentation-required funnel steps."
          action={
            <div className="flex items-center gap-2">
              <input
                ref={researchInput}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(event) => setResearchFile(event.target.files?.[0]?.name ?? null)}
              />
              <button
                type="button"
                onClick={() => researchInput.current?.click()}
                className="inline-flex items-center gap-1.5 rounded border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-2 py-1 text-[11px] text-[var(--color-fg-muted)] transition-colors hover:text-[var(--color-fg)]"
              >
                <FileUp className="h-3 w-3" />
                Upload User Research CSV
              </button>
              <Link
                to="/student-voice"
                className="inline-flex items-center rounded border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-2 py-1 text-[11px] text-[var(--color-fg-muted)] transition-colors hover:text-[var(--color-fg)]"
              >
                Open Student Voice
              </Link>
            </div>
          }
        />
        <CardBody className="grid gap-3 md:grid-cols-3">
          <BehaviourStat label="Backend-now signals" value="14" />
          <BehaviourStat label="Instrumentation-required funnel" value="13" />
          <BehaviourStat label="Research CSV" value={researchFile ? 'selected' : 'not uploaded'} />
          <p className="md:col-span-3 text-xs leading-relaxed text-[var(--color-fg-muted)]">
            First prompt, follow-up, feedback, transcript, annotation, lecture/OTT, hotspots, and high-cost low-CSAT can be built from backend data.
            Impressions, CTA clicks, panel opens, typed-but-not-submitted, and abandonment require session/FE events.
          </p>
        </CardBody>
      </Card>

      {/* Signals header with provenance */}
      <Card>
        <CardHeader
          title="Five behavioural signals"
          hint="Each card states the FE event name needed. Until events land in your sink, signals show MOCK with the trigger event noted."
          action={<DataSourceBadge provenance={behaviouralSignals.provenance} />}
        />
        <CardBody className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {behaviouralSignals.value.map((s) => (
            <BehaviouralSignalCard key={s.id} signal={s} />
          ))}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title="Missing image URL is also behavioural"
          hint="The engineering symptom is missing image context; the product behaviour is that many students are using Ask AI as an AI buddy or platform-support agent."
          action={<DataSourceBadge provenance={missingImageAnalysis.provenance} />}
        />
        <CardBody className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <BehaviourStat label="Queries not needing image" value={`${missingImageAnalysis.value.notImageNeededPct}%`} />
          <BehaviourStat label="Chitchat / platform-support share" value="61%" />
          <BehaviourStat label="Without-image CSAT" value={`${missingImageAnalysis.value.withoutImageCsat}%`} />
          <BehaviourStat label="With-image CSAT" value={`${missingImageAnalysis.value.withImageCsat}%`} />
          <div className="md:col-span-4 rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-3 text-xs leading-relaxed text-[var(--color-fg-muted)]">
            This is why the same analysis belongs in Engineering and Behavioural. Engineering needs to fix start-of-class image capture and post-class stale flags.
            Product needs to notice that students are asking non-slide questions inside Ask AI, and those questions are often served well.
          </div>
        </CardBody>
      </Card>

      {/* Composite vs explicit CSAT */}
      <Card>
        <CardHeader
          title="Composite satisfaction vs explicit CSAT"
          hint="Composite = 0.6·CSAT + 0.4·(1 − weighted behavioural signals). Where the dashed line drops below the solid one = silent fail."
          action={
            <div className="flex items-center gap-2">
              <DataSourceBadge provenance={dailyTrend.provenance} />
              <LayerTag layer="behavioural" />
            </div>
          }
        />
        <CardBody>
          <TrendChart
            data={dailyTrend.value}
            yDomain={[80, 96]}
            yFormatter={(v) => `${v.toFixed(0)}%`}
            series={[
              { key: 'csat', label: 'Explicit CSAT', color: 'oklch(0.65 0.19 280)' },
              { key: 'compositeSatisfaction', label: 'Composite (CSAT + behavioural)', color: 'oklch(0.78 0.15 78)', dashed: true },
            ]}
          />
          <p className="mt-2 text-[11px] leading-relaxed text-[var(--color-fg-subtle)]">
            CSAT is a noisy signal — students downvote correct-but-verbose answers and upvote wrong-but-confident ones.
            Composite catches the second case by penalising STT-deletes, follow-up-30s, and TTS-mute events.
          </p>
        </CardBody>
      </Card>

      {/* Pattern detector + prompt feedback */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader
            title="Pattern detector"
            hint="Behavioural anomalies in the last 72h."
          />
          <div className="max-h-[360px] overflow-y-auto">
            {behAnomalies.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-[var(--color-fg-subtle)]">
                No behavioural anomalies in the last 72h.
              </div>
            ) : (
              behAnomalies.map((a) => <AnomalyRow key={a.id} a={a} />)
            )}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Prompt-training feedback loop"
            hint="When a behavioural signal flagged a pattern, what prompt change did we ship? What was the delta?"
            action={<DataSourceBadge provenance={promptTrainingProvenance} />}
          />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-left text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-2 py-3 font-medium">Trigger signal</th>
                  <th className="px-2 py-3 font-medium">Prompt change</th>
                  <th className="px-2 py-3 font-medium">Owner</th>
                  <th className="px-2 py-3 font-medium text-right">Acc Δ</th>
                  <th className="px-5 py-3 font-medium text-right">CSAT Δ</th>
                </tr>
              </thead>
              <tbody>
                {promptTrainingFeedback.map((p) => (
                  <tr
                    key={p.id}
                    className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-bg-card-hover)] transition-colors"
                  >
                    <td className="px-5 py-3 tabular text-[var(--color-fg-muted)]">{p.date}</td>
                    <td className="px-2 py-3">
                      <div className="flex items-center gap-1.5">
                        {p.signalCode && (
                          <code className="rounded border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--color-fg-muted)]">
                            {p.signalCode}
                          </code>
                        )}
                        <span className="text-[var(--color-fg)]">{p.signal}</span>
                      </div>
                    </td>
                    <td className="px-2 py-3 text-[var(--color-fg-muted)]">{p.promptChange}</td>
                    <td className="px-2 py-3 font-mono text-[var(--color-fg-muted)]">{p.deployedBy}</td>
                    <td
                      className={`px-2 py-3 text-right tabular ${
                        p.accuracyDelta > 0 ? 'text-[var(--color-success)]' : p.accuracyDelta < 0 ? 'text-[var(--color-danger)]' : 'text-[var(--color-fg-subtle)]'
                      }`}
                    >
                      {p.accuracyDelta > 0 ? '+' : ''}
                      {p.accuracyDelta.toFixed(1)}pp
                    </td>
                    <td
                      className={`px-5 py-3 text-right tabular ${
                        p.csatDelta > 0 ? 'text-[var(--color-success)]' : p.csatDelta < 0 ? 'text-[var(--color-danger)]' : 'text-[var(--color-fg-subtle)]'
                      }`}
                    >
                      {p.csatDelta > 0 ? '+' : ''}
                      {p.csatDelta.toFixed(1)}pp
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

function BehaviourStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-[var(--color-fg-subtle)]">{label}</div>
      <div className="mt-1 text-lg font-semibold text-[var(--color-fg)]">{value}</div>
    </div>
  )
}
