-- Experiment readouts by Unleash/Admin experiment metadata (last 30d)
--
-- Output JSON shape:
-- { "data": [{
--   "experiment_id": "...",
--   "unleash_feature_name": "...",
--   "variant": "...",
--   "model": "...",
--   "queries": <int>,
--   "rated": <int>,
--   "csat_pct": <float>,
--   "downvote_pct": <float>,
--   "avg_processing_s": <float>,
--   "avg_stream_start_s": <float>,
--   "avg_cost_inr": <float>
-- }] }
--
-- If this returns only null/unknown experiment fields, the runtime has not yet
-- started logging the experiment assignment contract. The dashboard should show
-- instrumentation missing instead of deriving fake experiment impact.

with base as (
  select
    q.id,
    q.aiintentid,
    q.output,
    coalesce(
      json_extract_scalar(q.output, '$.metadata[0].experiment_id'),
      json_extract_scalar(q.output, '$.metadata[0].experimentId'),
      json_extract_scalar(q.output, '$.metadata[0].unleashExperimentName')
    ) as experiment_id,
    coalesce(
      json_extract_scalar(q.output, '$.metadata[0].unleash_feature_name'),
      json_extract_scalar(q.output, '$.metadata[0].unleashFeatureName')
    ) as unleash_feature_name,
    coalesce(
      json_extract_scalar(q.output, '$.metadata[0].variant'),
      json_extract_scalar(q.output, '$.metadata[0].variant_name'),
      json_extract_scalar(q.output, '$.metadata[0].unleashVariant')
    ) as variant,
    coalesce(json_extract_scalar(q.output, '$.metadata[0].model_name'), 'unknown') as model,
    try_cast(json_extract_scalar(q.output, '$.metadata[0].processing_time') as double) as processing_s,
    try_cast(json_extract_scalar(q.output, '$.metadata[0].stream_start_time') as double) as stream_start_s,
    try_cast(json_extract_scalar(q.output, '$.metadata[0].final_llm_cost') as double) * 86 as cost_inr
  from astracdc.silver_conversational_query_table q
  where q.intenttype = 'VIDEO_CO_PILOT'
    and date(q.createdat) >= date(current_timestamp - interval '30' day)
    and coalesce(json_extract_scalar(q.output, '$.metadata[0].category_name'), '') <> 'onboarding'
)
select
  coalesce(experiment_id, 'instrumentation_missing') as experiment_id,
  coalesce(unleash_feature_name, 'instrumentation_missing') as unleash_feature_name,
  coalesce(variant, 'instrumentation_missing') as variant,
  model,
  count(distinct b.id) as queries,
  count(distinct f.entity_id) as rated,
  100.0 * count(distinct case when f.rating = 6 then f.entity_id end)
    / nullif(count(distinct f.entity_id), 0) as csat_pct,
  100.0 * count(distinct case when f.rating = 0 then f.entity_id end)
    / nullif(count(distinct f.entity_id), 0) as downvote_pct,
  avg(processing_s) as avg_processing_s,
  avg(stream_start_s) as avg_stream_start_s,
  avg(cost_inr) as avg_cost_inr
from base b
left join astracdc.silver_prod_feedback_by_user_entity f
  on b.aiintentid = f.entity_id
  and f.type = 'copilot_message'
group by 1, 2, 3, 4
order by queries desc
