# Metabase paste-in queries — Ask AI eval dashboard

The dashboard reads two kinds of snapshots:

- `langfuse/` — populated automatically by `npm run lf:fetch`
- `metabase/` — populated either manually or by `npm run mb:fetch`.
  - Manual: run each `.sql` in Metabase / Raven, download JSON, paste into the matching `.json` file.
  - Automated: `mb:fetch` posts whitelisted SQL files to Raven Metabase `/api/dataset` and writes the matching `.json`.

If a `.json` file is missing or empty, the dashboard falls back to the mock data and shows a `MOCK` badge on that panel. As soon as you paste real data in, the badge flips to `MB` (Metabase) and the panel goes live.

---

## How to refresh

For each query below:

1. Open Metabase → New question → Native SQL.
2. Paste the contents of the `.sql` file.
3. Run.
4. Click the gear icon → Download results → JSON.
5. Save the file as the matching `.json` filename in this folder (overwrite the stub).
6. Refresh the dashboard tab.

The dashboard auto-imports any new JSON you drop in via Vite's HMR.

---

## How to refresh with `mb:fetch`

Use this only with an approved auth value. The browser can call `/api/dataset`
because it has your authenticated Metabase cookie; this Node script needs the
same permission server-side.

```bash
export METABASE_BASE_URL="https://metabase-raven-data.penpencil.co"
export METABASE_DATABASE_ID=894 # Trino-Prod
export METABASE_SESSION_COOKIE='metabase.SESSION=...; metabase.TIMEOUT=...'

npm run mb:fetch -- --list
npm run mb:fetch -- --smoke
npm run mb:fetch -- --only 02_chapter_csat
npm run mb:fetch -- --all
npm run mb:fetch -- --only 09_transcript_presence
```

Blocked snapshots stay empty until their upstream data exists:

- `06_image_needed_split.json` needs the image-needed classifier.
- `07_behavioural_signals.json` needs FE events in the warehouse.
- `08_sme_queue.json` needs the SME workbook summarized manually or ingested.

---

## Files

| Panel(s) on dashboard | SQL file | JSON paste-target | Required? |
|---|---|---|---|
| Three-bucket CSAT (Quality) | `queries/01_three_bucket_csat.sql` | `01_three_bucket_csat.json` | needed for Naresh's three-bucket panel |
| Chapter heatmap + judge×SME table (Quality) | `queries/02_chapter_csat.sql` | `02_chapter_csat.json` | needed for chapter heatmap |
| Top failure modes (Quality, Pulse) | `queries/03_downvote_reasons.sql` | `03_downvote_reasons.json` | populates rubric counts where production has reason chips |
| Model bake-off (Pulse, Models) | `queries/04_model_csat.sql` | `04_model_csat.json` | optional — Langfuse already gives p95 + mix; Trino gives CSAT-by-model |
| After-class-end split (Quality, Engineering link-out) | `queries/05_after_class_end.sql` | `05_after_class_end.json` | optional |
| Image-needed split — needs the L1.13 classifier (Quality) | `queries/06_image_needed_split.sql` | `06_image_needed_split.json` | blocked on classifier; safe to skip |
| Behavioural FE-event proxies (Behavioural) | `queries/07_behavioural_signals.sql` | `07_behavioural_signals.json` | blocked on FE instrumentation; safe to skip |
| SME portal queue (Production Eval) | `queries/08_sme_queue.sql` | `08_sme_queue.json` | manual — paste from SME XLSX or skip |
| Transcript presence (Engineering) | `queries/09_transcript_presence.sql` | `09_transcript_presence.json` | useful grounding-quality signal |
| Experiment impact readouts (Experiments) | `queries/10_experiment_readouts.sql` | `10_experiment_readouts.json` | requires experiment/variant metadata in runtime logs |

Optional queries are safe to leave empty — those panels will show mock data with a `MOCK · pending` badge until paste arrives.

---

## Date conventions

All queries default to **last 30 days, ending today** unless stated. Adjust the
`date(createdat) >= date('YYYY-MM-DD')` line in each `.sql` if you want a
different window.

All queries follow the data bible's grain rules:

- `intenttype = 'VIDEO_CO_PILOT'`
- exclude onboarding: `coalesce(json_extract_scalar(output, '$.metadata[0].category_name'), '') <> 'onboarding'`
- feedback type: `f.type = 'copilot_message'`
- CSAT formula: `100.0 * count(distinct case when rating = 6 then entity_id end) / count(distinct entity_id)`

---

## When you don't have the data

If a query produces zero rows (e.g., FE events not yet instrumented), drop a JSON like:

```json
{ "data": [], "note": "FE event not yet instrumented" }
```

The dashboard will show a `MOCK · pending` badge with that note hovered.
