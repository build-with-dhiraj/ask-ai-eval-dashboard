-- Behavioural signals — BLOCKED on FE instrumentation
--
-- Five behavioural signals from WHAT_CAN_WE_EVALUATE.md L4.x / L6.x:
--   stt_recorded_then_deleted, follow_up_within_30s, retry_with_annotation,
--   tts_played_then_muted, session_abandoned_mid_stream
--
-- These come from FE engagement events, not from the Trino conversational table.
-- This stub assumes the events land in `astracdc.silver_fe_events` (proposed).
-- Until then, leave the JSON file empty and the dashboard will show MOCK + pending.
-- Output JSON shape: { "data": [{ "signal": "...", "fe_event_name": "...", "rate_pct_24h": <float>, "baseline_pct_30d": <float>, "most_affected_chapter": "..." }] }

with events as (
  select
    user_id,
    event_name,
    timestamp,
    metadata
  from astracdc.silver_fe_events  -- ← proposed FE event sink
  where date(timestamp) >= date('2026-03-26')
    and event_name in (
      'ask_ai_stt_recorded_deleted',
      'ask_ai_followup_within_30s',
      'ask_ai_retry_with_annotation',
      'ask_ai_tts_muted_5s',
      'ask_ai_session_abandoned_mid_stream'
    )
),
totals as (
  select count(distinct user_id) as users_24h
  from astracdc.silver_conversational_query_table
  where intenttype = 'VIDEO_CO_PILOT'
    and date(createdat) >= date(current_timestamp - interval '1' day)
)
select
  e.event_name as fe_event_name,
  100.0 * count(*) / nullif((select users_24h from totals), 0) as rate_pct_24h,
  null as baseline_pct_30d,         -- baseline from a 30d aggregation (not shown for brevity)
  null as most_affected_chapter
from events e
where date(e.timestamp) >= date(current_timestamp - interval '1' day)
group by 1
