-- Image-needed split — BLOCKED on the L1.13 classifier
--
-- This query is a stub. It will return an empty result until Deepesh's
-- image_needed_classifier output is logged into the trace metadata.
--
-- Once available (proposed: $.metadata[0].image_needed_classified = true|false),
-- swap the `null` below for the real boolean and rerun.
-- Output JSON shape: { "data": [{ "bucket": "...", "queries": <int>, "rated": <int>, "csat_pct": <float> }] }

select
  case
    when coalesce(json_extract_scalar(q.output, '$.metadata[0].image_url'), '') <> '' then 'with_image'
    when null then 'image_missing_needed'   -- ← replace `null` with classifier boolean
    else 'image_missing_not_needed'
  end as bucket,
  count(distinct q.id) as queries,
  count(distinct f.entity_id) as rated,
  100.0 * count(distinct case when f.rating = 6 then f.entity_id end)
    / nullif(count(distinct f.entity_id), 0) as csat_pct
from astracdc.silver_conversational_query_table q
left join astracdc.silver_prod_feedback_by_user_entity f
  on q.aiintentid = f.entity_id
  and f.type = 'copilot_message'
where q.intenttype = 'VIDEO_CO_PILOT'
  and date(q.createdat) >= date('2026-03-26')
  and coalesce(json_extract_scalar(q.output, '$.metadata[0].category_name'), '') <> 'onboarding'
group by 1
