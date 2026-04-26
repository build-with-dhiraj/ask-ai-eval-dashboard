-- SME portal queue — manual paste from SME XLSX (until SME portal API exists)
--
-- Either paste from XLSX directly into the JSON, or run this query if you've
-- ingested the SME XLSX into a Trino table (e.g. `analyst_workbooks.sme_focus_workbook`).
-- Output JSON shape: { "data": [{ "chapter": "...", "subject": "...", "samples_pending": <int>, "sme_assigned": "...", "oldest_pending_hours": <int>, "tat_target_hours": 24 }] }

select
  chapter,
  subject,
  count(*) filter (where eval_pfn_clean is null) as samples_pending,
  any_value(auditor_assigned) as sme_assigned,
  date_diff('hour', max(case when eval_pfn_clean is null then audit_event_count_at end), current_timestamp) as oldest_pending_hours,
  24 as tat_target_hours
from analyst_workbooks.sme_focus_workbook
where date(audit_event_count_at) >= date('2026-03-26')
group by 1, 2
having count(*) filter (where eval_pfn_clean is null) > 0
order by oldest_pending_hours desc
limit 50
