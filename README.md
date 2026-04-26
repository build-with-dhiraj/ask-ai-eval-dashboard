# Ask AI · Evaluation & Observability Dashboard (MVP)

A thin opinionated wrapper on top of **Langfuse** + **Metabase** + **Slack**
that synthesises real production data for the Ask AI / Chakra AI / Video Copilot
product. Four pages (Pulse, Quality, Behavioural, Production Eval) plus a
locked SME rubric as the spine.

This is an **MVP**, not a prototype: every panel is wired to a real data
source where possible, and every panel that's still mocked carries a
`MOCK` / `PENDING` badge that explains exactly what's missing.

---

## Run it

```bash
# 1. install (once)
npm install

# 2. pull a fresh Langfuse snapshot
source ../../../.langfuse-env  # exports LANGFUSE_PUBLIC_KEY / SECRET_KEY / HOST
npm run lf:fetch

# 3. dev
npm run dev
# → http://localhost:5173 (or 5174 if 5173 is taken)
```

Re-run `npm run lf:fetch` whenever you want to refresh the Langfuse numbers.
The dashboard tab will hot-reload with the new data.

### Refresh Metabase / Raven snapshots

The Metabase-backed panels read JSON files from `src/data/snapshots/metabase/`.
You can still paste JSON manually, but the repo also has a direct Metabase API
fetcher for the Raven fork:

```bash
export METABASE_BASE_URL="https://metabase-raven-data.penpencil.co"
export METABASE_DATABASE_ID=894 # Trino-Prod
export METABASE_SESSION_COOKIE='metabase.SESSION=...'

npm run mb:fetch
```

Useful variants:

```bash
npm run mb:fetch -- --only 02_chapter_csat
npm run mb:fetch -- --include-blocked
```

The script calls Metabase's deterministic `POST /api/dataset` endpoint. Raven is
still useful for validating and improving SQL, but deterministic dashboard
refreshes should run the checked-in SQL files directly.

### Wire the Master Judge eval rule (the BLOCKER)

```bash
npm run lf:wire           # dry-run runbook — read-only, prints the recipe
npm run lf:wire -- --smoke  # creates a low-impact Toxicity rule on 1% sample
                            # (proves the wiring works without touching judge semantics)
npm run lf:wire -- --apply  # prints the Master Judge production rule payload
                            # to copy into the Langfuse UI
```

The wire script is **dry-run by default**. Even `--apply` only prints curl/payloads
because the underlying `chakra_master_judge_5D_evaluator` evaluator must be
created in the Langfuse UI first (Step 1 in the runbook).

---

## Where the data comes from

Every panel on the dashboard reads from `src/data/source.ts`, which pulls from
three layers (in priority order):

| Source                   | Where on disk                              | How it's refreshed                       |
|--------------------------|--------------------------------------------|------------------------------------------|
| Langfuse (live snapshot) | `src/data/snapshots/langfuse/*.json`       | `npm run lf:fetch`                       |
| Metabase (paste-in)      | `src/data/snapshots/metabase/*.json`       | manual paste — see `metabase/README.md`  |
| Mock fallback            | `src/data/mockData.ts`                     | source-controlled                        |

Each panel has a `<DataSourceBadge>` showing which source it's reading from
and when it was last refreshed.

### What's already live (Langfuse)

Pulled by `npm run lf:fetch`:

- **Pulse KPIs**: daily volume (30d), latency p95 (30d, `video_co_pilot` span),
  CSAT % (Data Bible §5.6 convention: `value=6 / (value=6 + value=0)`),
  cost per call (when ingestion is on)
- **Pulse quality trend**: real Langfuse `csat` daily avg_value mapped to %
- **Production Eval setup status**: prompts (14), evaluators (29), eval rules
  (currently 0 — the known blocker), datasets (8), score configs (0), CSAT
  raw counts (14d)
- **Production prompt panel**: the actual `chakra_master_judge_test_5D` v7
  chat prompt deployed to production, rendered in-app with both messages
  expandable
- **Datasets ledger** + **Evaluator catalogue**

### What needs Metabase paste (Trino)

Run the SQL in `src/data/snapshots/metabase/queries/*.sql`, paste the JSON
results into the matching `*.json` file. See
[`src/data/snapshots/metabase/README.md`](src/data/snapshots/metabase/README.md).

You can also refresh the paste-target JSON files through the Raven Metabase fork
once you have an approved server-side auth value:

```bash
export METABASE_BASE_URL="https://metabase-raven-data.penpencil.co"
export METABASE_DATABASE_ID=894 # Trino-Prod
export METABASE_SESSION_COOKIE='metabase.SESSION=...; metabase.TIMEOUT=...'

npm run mb:fetch -- --smoke
npm run mb:fetch -- --only 02_chapter_csat
npm run mb:fetch -- --only 09_transcript_presence
npm run mb:fetch -- --all
```

`mb:fetch` posts the whitelisted SQL files to Metabase `/api/dataset` and writes
only sanitized JSON snapshots into `src/data/snapshots/metabase/*.json`.
Do not commit auth values.

| Panel | SQL file | Required? |
|---|---|---|
| Three-bucket CSAT | `01_three_bucket_csat.sql` | for Naresh's panel |
| Chapter heatmap + judge×SME table | `02_chapter_csat.sql` | yes |
| Top failure modes (proxy via downvote reasons) | `03_downvote_reasons.sql` | optional |
| Model bake-off CSAT | `04_model_csat.sql` | optional |
| After-class-end split | `05_after_class_end.sql` | optional |
| Image-needed split | `06_image_needed_split.sql` | blocked on classifier |
| Behavioural FE-event signals | `07_behavioural_signals.sql` | blocked on FE events |
| SME portal queue | `08_sme_queue.sql` | optional |

If a JSON is empty, the dashboard falls back to mock + a `PENDING` badge
explaining what to wire.

### What's still mocked (with reason)

- **Master Judge tag counts** on the Rubric Scoreboard — the prompt is
  deployed but no Langfuse evaluation rule currently fires it on production
  traces. **The single biggest unlock**: wire one rule to fire it on a 10%
  sample.
- **Judge × SME agreement, judge confidence, NOT_JUDGABLE rate** — same
  unblock.
- **Behavioural signal rates** — FE events not yet instrumented.
- **Self-learning loop outflow** — manual log; will become auto-tracked once
  prompt-change events land in Langfuse.
- **Alert events feed** — pending Langfuse webhook → Slack permalink ingest.

---

## Project layout

```
src/
├── App.tsx                       # 4-route SPA
├── pages/
│   ├── Pulse.tsx                 # / — 10s triage
│   ├── Quality.tsx               # /quality — was the answer good?
│   ├── Behavioural.tsx           # /behavioural — what did students do?
│   └── ProductionEval.tsx        # /production-eval — is the loop closing?
├── components/
│   ├── DataSourceBadge.tsx       # provenance pill on every panel
│   ├── SnapshotBanner.tsx        # global Langfuse freshness banner
│   ├── RubricScoreboard.tsx      # locked SME 5×17×3 rubric
│   ├── BehaviouralSignalCard.tsx # 5 signal cards
│   ├── OfflineVsProductionScatter.tsx
│   ├── LayerStatusGrid.tsx       # 4-square layer triage
│   ├── LayerTag.tsx
│   ├── RuleBadge.tsx + RuleBadgePopover.tsx  # threshold-to-Slack
│   ├── AlertFeed.tsx             # last 5 fires
│   ├── LinkedToolsStrip.tsx      # Langfuse / Metabase / Slack drill-out
│   └── KPICard.tsx, Card.tsx, TrendChart.tsx, Sidebar.tsx, Topbar.tsx, …
├── data/
│   ├── source.ts                 # unified data source w/ provenance
│   ├── mockData.ts               # mock fallback + locked rubric breakdown
│   └── snapshots/
│       ├── langfuse/             # auto-pulled
│       └── metabase/             # paste-in
├── lib/utils.ts
└── index.css
scripts/
└── fetch-langfuse.mjs            # the lf:fetch script
```

---

## Threshold-to-Slack rules

12 rules seeded into `alertRules` (in `src/data/mockData.ts`), all routed to
`#chakra-ai-product-ds`. Every metric card shows a `<RuleBadge>` that opens
a popover with rule details, last 5 fires, and three drill-out links
(Langfuse trace filter, Metabase panel, Slack thread permalink).

---

## SME rubric (locked, the spine)

Source: `PW APP-Ask AI-EVALUATION-AI Evaluation_ New SOP + Rubric - Final (3).csv`

- **5 axial categories** × **17 issue tags** × **3 bands** (PASS / NEUTRAL / FAIL)
- Maps 1:1 to the deployed Master Judge v7 output (A1–A6 academic / B1–B6 experience)
- Same schema is used by SMEs in audit, Master Judge in production, and the
  dashboard's `RubricScoreboard` panel.

---

## What to ship next (priority order)

1. **Wire one Langfuse evaluation rule** to fire `chakra_master_judge_test_5D` v7 on a 10% sample of production traces. Unlocks every judge column on the dashboard.
2. **Image-needed classifier** (~half day, gpt-5-nano). Unlocks the third bucket of Three-bucket CSAT.
3. **Pasted Metabase JSONs** for chapter heatmap and model bake-off (~1 hour each).
4. **SME XLSX → Langfuse score ingest job** (~1 day). Unlocks judge-vs-SME agreement, the 9pp gap measurement.
5. **FE events** for the 5 behavioural signals (~ depends on FE work).

---

## Authority

This dashboard does not write to any production system. All connections are
read-only. Langfuse keys live in `.langfuse-env` (gitignored). The dashboard
is a static Vite SPA — secrets never reach the browser bundle.
