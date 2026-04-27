/**
 * Typed accessors over Metabase paste-in JSON snapshots.
 *
 * Workflow: run queries/*.sql in Metabase, paste JSON results into the matching
 * file in this folder, refresh the dashboard. See ./README.md.
 *
 * Each accessor returns:
 *   { data: T[], note?: string, fetchedAt?: string }
 *
 * If `data.length === 0`, the dashboard shows a MOCK fallback for that panel.
 */

import threeBucketCsat from './01_three_bucket_csat.json' with { type: 'json' }
import chapterCsat from './02_chapter_csat.json' with { type: 'json' }
import downvoteReasons from './03_downvote_reasons.json' with { type: 'json' }
import modelCsat from './04_model_csat.json' with { type: 'json' }
import afterClassEnd from './05_after_class_end.json' with { type: 'json' }
import imageNeededSplit from './06_image_needed_split.json' with { type: 'json' }
import behaviouralSignalsRaw from './07_behavioural_signals.json' with { type: 'json' }
import smeQueueRaw from './08_sme_queue.json' with { type: 'json' }
import transcriptPresenceRaw from './09_transcript_presence.json' with { type: 'json' }
import experimentReadoutsRaw from './10_experiment_readouts.json' with { type: 'json' }

export type MbEnvelope<T> = { data: T[]; note?: string; fetchedAt?: string }

function asEnvelope<T>(raw: unknown): MbEnvelope<T> {
  const e = (raw ?? {}) as MbEnvelope<T>
  return { data: e.data ?? [], note: e.note, fetchedAt: e.fetchedAt }
}

export type MbThreeBucketCsat = {
  bucket: 'with_image' | 'image_missing_needed' | 'image_missing_not_needed' | string
  queries: number
  rated: number
  csat_pct: number | null
}
export const mbThreeBucketCsat = asEnvelope<MbThreeBucketCsat>(threeBucketCsat)

export type MbChapterCsat = {
  subject: string
  chapter: string
  queries: number
  ratings: number
  csat_pct: number | null
  downvotes: number
}
export const mbChapterCsat = asEnvelope<MbChapterCsat>(chapterCsat)

export type MbDownvoteReason = {
  reason: 'incorrect' | 'took_too_long' | 'voice_issues' | 'formatting' | 'cant_understand' | 'unspecified' | string
  count: number
  share_pct: number
}
export const mbDownvoteReasons = asEnvelope<MbDownvoteReason>(downvoteReasons)

export type MbModelCsat = {
  model: string
  queries: number
  rated: number
  csat_pct: number | null
  downvote_pct: number | null
  annotated_pct: number | null
  mic_pct: number | null
}
export const mbModelCsat = asEnvelope<MbModelCsat>(modelCsat)

export type MbAfterClassEnd = {
  bucket: 'recorded' | 'live_during_class' | 'live_after_endtime' | string
  queries: number
  image_missing_pct: number | null
}
export const mbAfterClassEnd = asEnvelope<MbAfterClassEnd>(afterClassEnd)

export type MbImageNeededSplit = MbThreeBucketCsat
export const mbImageNeededSplit = asEnvelope<MbImageNeededSplit>(imageNeededSplit)

export type MbBehaviouralSignal = {
  fe_event_name: string
  rate_pct_24h: number | null
  baseline_pct_30d: number | null
  most_affected_chapter: string | null
}
export const mbBehaviouralSignals = asEnvelope<MbBehaviouralSignal>(behaviouralSignalsRaw)

export type MbSmeQueueRow = {
  chapter: string
  subject: string
  samples_pending: number
  sme_assigned: string
  oldest_pending_hours: number
  tat_target_hours: number
}
export const mbSmeQueue = asEnvelope<MbSmeQueueRow>(smeQueueRaw)

export type MbTranscriptPresenceRow = {
  doubt_source: string
  model: string
  transcript_present: boolean
  queries: number
  rated: number
  csat_pct: number | null
  downvote_pct: number | null
}
export const mbTranscriptPresence = asEnvelope<MbTranscriptPresenceRow>(transcriptPresenceRaw)

export type MbExperimentReadoutRow = {
  experiment_id: string
  unleash_feature_name: string
  variant: string
  model: string
  queries: number
  rated: number
  csat_pct: number | null
  downvote_pct: number | null
  avg_processing_s: number | null
  avg_stream_start_s: number | null
  avg_cost_inr: number | null
}
export const mbExperimentReadouts = asEnvelope<MbExperimentReadoutRow>(experimentReadoutsRaw)
