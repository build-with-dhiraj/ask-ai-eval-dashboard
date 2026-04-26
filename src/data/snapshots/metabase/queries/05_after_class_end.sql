-- After-class-end split — confirms the 87% replay finding from NO_IMAGE_URL_ANALYSIS.md
-- Output JSON shape: { "data": [{ "bucket": "...", "queries": <int>, "image_missing_pct": <float> }] }

with q as (
  select
    q.id,
    json_extract_scalar(q.output, '$.metadata[0].image_url') as image_url,
    cast(json_extract(q.output, '$.metadata[0].is_live') as boolean) as is_live,
    json_extract_scalar(q.output, '$.metadata[0].video_type_id') as schedule_id,
    q.createdat
  from astracdc.silver_conversational_query_table q
  where q.intenttype = 'VIDEO_CO_PILOT'
    and date(q.createdat) >= date('2026-03-26')
    and coalesce(json_extract_scalar(q.output, '$.metadata[0].category_name'), '') <> 'onboarding'
)
select
  case
    when not q.is_live then 'recorded'
    when q.is_live and q.createdat > s.endtime then 'live_after_endtime'
    else 'live_during_class'
  end as bucket,
  count(*) as queries,
  100.0 * sum(case when coalesce(q.image_url, '') = '' then 1 else 0 end) / count(*) as image_missing_pct
from q
left join cdp_revenue.gold_batch_subject_schedules s on q.schedule_id = s._id
group by 1
order by queries desc
