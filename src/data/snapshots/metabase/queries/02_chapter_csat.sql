-- Chapter heatmap + judge×CSAT×SME table (production CSAT column)
-- One row per (subject, chapter) for last 30 days.
-- Output JSON shape: { "data": [{ "subject": "...", "chapter": "...", "ratings": <int>, "csat_pct": <float>, "downvotes": <int> }] }

with q as (
  select
    q.id,
    q.aiintentid,
    json_extract_scalar(q.output, '$.metadata[0].video_type_id') as schedule_id,
    date(q.createdat) as date
  from astracdc.silver_conversational_query_table q
  where q.intenttype = 'VIDEO_CO_PILOT'
    and date(q.createdat) >= date('2026-03-26')
    and coalesce(json_extract_scalar(q.output, '$.metadata[0].category_name'), '') <> 'onboarding'
),
fb as (
  select entity_id, rating
  from astracdc.silver_prod_feedback_by_user_entity
  where type = 'copilot_message'
)
select
  coalesce(br.name, 'Unknown subject') as subject,
  coalesce(tag.standardchaptername, tag.name, 'Unknown chapter') as chapter,
  count(distinct q.id) as queries,
  count(distinct fb.entity_id) as ratings,
  100.0 * count(distinct case when fb.rating = 6 then fb.entity_id end)
    / nullif(count(distinct fb.entity_id), 0) as csat_pct,
  count(distinct case when fb.rating = 0 then fb.entity_id end) as downvotes
from q
left join fb on q.aiintentid = fb.entity_id
left join cdp_revenue.gold_batch_subject_schedules s on q.schedule_id = s._id
left join user_experience.gold_batch_subjects bs on s.batchsubjectid = bs._id
left join cdp_revenue.gold_subjects gs on bs.subjectid = gs._id
left join qbg_prod.bronze_subjects br on gs.qbgsubjectid = br.unique_id
left join cdp_revenue.vw_gold_batch_tags_pw tag on element_at(s.tags, 1) = tag._id
where coalesce(tag.standardchaptername, tag.name) is not null
group by 1, 2
having count(distinct fb.entity_id) >= 100  -- chapters with enough volume to matter
order by ratings desc
limit 80
