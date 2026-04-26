-- Transcript presence by source and model (last 30d)
--
-- Why this matters:
-- Ask AI is expected to use transcript context, but production data shows many
-- traces with isTranscriptPresent=false. This cut makes transcript availability
-- visible as an engineering + quality signal.
--
-- Output JSON shape:
-- { "data": [{ "doubt_source": "...", "model": "...", "transcript_present": true|false, "queries": <int>, "rated": <int>, "csat_pct": <float>, "downvote_pct": <float> }] }

select
  coalesce(json_extract_scalar(q.output, '$.metadata[0].doubt_source'), 'unknown') as doubt_source,
  coalesce(json_extract_scalar(q.output, '$.metadata[0].model_name'), 'unknown') as model,
  cast(coalesce(json_extract_scalar(q.output, '$.metadata[0].isTranscriptPresent'), 'false') as boolean) as transcript_present,
  count(distinct q.id) as queries,
  count(distinct f.entity_id) as rated,
  100.0 * count(distinct case when f.rating = 6 then f.entity_id end)
    / nullif(count(distinct f.entity_id), 0) as csat_pct,
  100.0 * count(distinct case when f.rating = 0 then f.entity_id end)
    / nullif(count(distinct f.entity_id), 0) as downvote_pct
from astracdc.silver_conversational_query_table q
left join astracdc.silver_prod_feedback_by_user_entity f
  on q.aiintentid = f.entity_id
  and f.type = 'copilot_message'
where q.intenttype = 'VIDEO_CO_PILOT'
  and date(q.createdat) >= date('2026-03-26')
  and coalesce(json_extract_scalar(q.output, '$.metadata[0].category_name'), '') <> 'onboarding'
group by 1, 2, 3
order by queries desc
limit 50
