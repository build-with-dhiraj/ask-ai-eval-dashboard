-- Downvote reason chips → rough rubric tag counts (last 30d)
-- Trino feedback has free-text + reason codes per
-- "06_Feedback_Form_Questionnaire.md". Five canonical codes:
-- incorrect / took_too_long / voice_issues / formatting / cant_understand
-- Plus free-text in `text` column.
-- Output JSON shape: { "data": [{ "reason": "...", "count": <int>, "share_pct": <float> }] }
-- The dashboard maps these to rubric tags A1/A2 (incorrect → conceptual or misunderstood),
-- L1 (took too long), L3 (voice), F1/F2 (formatting), I1 (can't understand).

select
  coalesce(reason_code, 'unspecified') as reason,
  count(*) as count,
  100.0 * count(*) / sum(count(*)) over () as share_pct
from (
  select
    case
      when lower(coalesce(text, '')) like '%incorrect%' or lower(coalesce(text, '')) like '%wrong%' then 'incorrect'
      when lower(coalesce(text, '')) like '%took too long%' or lower(coalesce(text, '')) like '%slow%' then 'took_too_long'
      when lower(coalesce(text, '')) like '%voice%' or lower(coalesce(text, '')) like '%audio%' then 'voice_issues'
      when lower(coalesce(text, '')) like '%format%' or lower(coalesce(text, '')) like '%symbol%' then 'formatting'
      when lower(coalesce(text, '')) like '%understand%' or lower(coalesce(text, '')) like '%clear%' then 'cant_understand'
      else null
    end as reason_code
  from astracdc.silver_prod_feedback_by_user_entity
  where type = 'copilot_message'
    and rating = 0
    and date(timestamp) >= date('2026-03-26')
) sub
group by 1
order by count desc
