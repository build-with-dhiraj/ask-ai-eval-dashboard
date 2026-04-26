-- Model bake-off — CSAT by model (last 30d)
-- Output JSON shape: { "data": [{ "model": "...", "queries": <int>, "rated": <int>, "csat_pct": <float>, "downvote_pct": <float>, "annotated_pct": <float>, "mic_pct": <float> }] }

select
  coalesce(json_extract_scalar(q.output, '$.metadata[0].model_name'), 'unknown') as model,
  count(distinct q.id) as queries,
  count(distinct f.entity_id) as rated,
  100.0 * count(distinct case when f.rating = 6 then f.entity_id end)
    / nullif(count(distinct f.entity_id), 0) as csat_pct,
  100.0 * count(distinct case when f.rating = 0 then f.entity_id end)
    / nullif(count(distinct f.entity_id), 0) as downvote_pct,
  100.0 * count(distinct case when cast(json_extract(q.output, '$.metadata[0].is_annotated') as boolean) then q.id end)
    / nullif(count(distinct q.id), 0) as annotated_pct,
  100.0 * count(distinct case when coalesce(q.mediaurl, '') <> '' then q.id end)
    / nullif(count(distinct q.id), 0) as mic_pct
from astracdc.silver_conversational_query_table q
left join astracdc.silver_prod_feedback_by_user_entity f
  on q.aiintentid = f.entity_id
  and f.type = 'copilot_message'
where q.intenttype = 'VIDEO_CO_PILOT'
  and date(q.createdat) >= date('2026-03-26')
  and coalesce(json_extract_scalar(q.output, '$.metadata[0].category_name'), '') <> 'onboarding'
  and json_extract_scalar(q.output, '$.metadata[0].model_name') is not null
group by 1
order by queries desc
