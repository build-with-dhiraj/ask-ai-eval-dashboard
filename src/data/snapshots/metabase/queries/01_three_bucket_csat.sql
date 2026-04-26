-- Three-bucket CSAT — Naresh's ask
-- Splits CSAT by image presence × image-need.
-- The 3rd bucket (image-needed × missing) is the real defect rate.
-- Bucket: with_image / image_missing_not_needed / image_missing_needed
--
-- The 'image_needed' classifier is L1.13 from WHAT_CAN_WE_EVALUATE.md and is not
-- yet wired. Until then, this query collapses to two buckets (with_image / without_image)
-- and the third bucket reads from the classifier output once it lands.
--
-- Returns one row per bucket.
-- Output JSON shape: { "data": [{ "bucket": "...", "queries": <int>, "rated": <int>, "csat_pct": <float> }] }

select
  case
    when coalesce(json_extract_scalar(q.output, '$.metadata[0].image_url'), '') <> '' then 'with_image'
    -- when image_needed_classifier(q.query) = true then 'image_missing_needed'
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
