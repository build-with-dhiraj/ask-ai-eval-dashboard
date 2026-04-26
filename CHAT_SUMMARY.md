# Chat summary — Ask AI eval & observability dashboard

A condensed record of the journey from "build me an eval dashboard for Ask AI" to a working MVP that pulls real production data from Langfuse, with a clear runbook for the remaining wire-up.

---

## 1. The brief

Build a world-class evaluation and observability dashboard for **Ask AI / Chakra AI / Video Copilot** — PhysicsWallah's in-video AI tutor. Targets 100M queries / year. Audience: PMs (Ajay, Hemant, Dhiraj), DS (Naresh, Anshik, Deepesh, Satyam), product ops (Garima), engineers. Practical, simple, insightful — not over-engineered.

Constraints set up front:
- Dashboard is a **thin opinionated wrapper** on top of Langfuse + Metabase + Slack — not a rebuild of those tools.
- The **locked SME rubric** (5 axial categories × 17 issue tags × 3 bands: PASS / NEUTRAL / FAIL) is the spine. It's already used by SMEs in production audit.
- **Ideal prod eval prompt assumption**: until the real one is finalised, assume an output contract that maps 1:1 onto the SME rubric.
- Apply Musk's 5-step algorithm: question every requirement, delete, simplify, accelerate, automate.
- No production writes. Read-only against Langfuse and Metabase.

## 2. Discovery (what already existed)

Pulled deeply from the workspace before writing any code:

- **Governance Playbook 2026 Q2** — 3-layer eval stack (engineering, judge, SME), 5D rubric, binary kill switch, KR3 calibration targets (Pearson ≥ 0.75, judge-SME band match ≥ 85%).
- **Master Judge prompt `chakra_master_judge_test_5D` v7** — deployed to Langfuse, production label, but **0 evaluation rules wired**. Prompt exists; the loop is open.
- **Online + Offline eval prompts** (5D / 4D) — Online is reference-free, Offline uses ideal answers.
- **9pp gap finding** — SME 92% vs LLM-as-Judge 83% on the same data, plus same-model bias when judge and answerer share a family.
- **Golden Data SOP** — 350 SDE + 100 Ask AI production samples per chapter for JNF, with 33% upvoted / 33% downvoted / 33% no-vote split.
- **Final SME rubric CSV** — 5 axial × 17 issue tags × 3 bands. Locked.
- **Production prompt** — adaptive language (Hinglish), emoji policy, repetition avoidance.
- **Langfuse export (Apr 23)** — 1.93M traces / 14 days, ~93% CSAT, ~12.34s p95 latency, but **judge-score columns empty**.
- **Data Bible** — Trino spine: `astracdc.silver_conversational_query_table` (4.14M rows), `silver_prod_feedback_by_user_entity`, batch / schedule / chapter joins, the documented CSAT formula `count(rating=6) / count(distinct entity_id) = 93.0%`.
- **Engineering API tracing PRD** — Kafka `ask-ai-api-traces` table schema, 8-step pipeline with error-step taxonomy.
- **Ask AI Arena prototype** — Dhiraj's earlier vibe-coded SME audit + golden-data creation tool.

## 3. Strategic decisions (the Musk pass)

| Question | Decision |
|---|---|
| 8 dashboard pages? | Cut to 4. Engineering / Models / Alerts / Trace already live in Metabase / Langfuse / Slack — we link out, not rebuild. |
| Build a behavioural-event ingestion pipeline? | No. FE events not yet instrumented. Place 5 cards with the FE event names needed; light up when events ship. |
| Chase 0.75 Pearson with raw CSAT? | No — CSAT is a noisy signal (students downvote correct-but-verbose, upvote wrong-but-confident). Track downvote-catch and upvote-approval rates instead. |
| Replace the rubric with our own taxonomy? | No. Rubric is locked; we wire it as the spine. Master Judge output, SME audit form, dashboard panel, and alert rules all share the same schema. |
| Ship Trace forensics in v1? | No initially, yes in v1.2. Once real Langfuse trace data flowed in, added /trace as a 5th page. |
| Build a real prompt-training feedback loop? | Out of scope. Surface the **outflow** (deployed patches + accuracy delta), not the internals. |

## 4. Build phases

### Phase 0 — scaffold

Vite + React + TypeScript + Tailwind v4 + recharts. Layout shell, sidebar, topbar, theme tokens (zinc dark by default), KPICard, Card, Sparkline, StatusDot, TrendChart.

### Phase 1 — routes + components + mock

Sidebar restructured into PULSE / LAYERS / CROSS groups. 4 routes (Pulse, Quality, Behavioural, Production Eval). 7 reusable components: `LayerTag`, `RuleBadge` + `RuleBadgePopover`, `AlertFeed`, `BehaviouralSignalCard`, `RubricScoreboard`, `OfflineVsProductionScatter`, `LinkedToolsStrip`. Mock data extended with the 17 locked rubric tags, 12 alert rules, 16 alert events, 5 behavioural signals, 4 prompt-training entries.

### Phase 2 — Pulse + Quality

`LayerStatusGrid`, layer-tagged KPI strip, AlertFeed (last 5), Quality trend, Top failure modes (rubric snippet). Quality page got the full RubricScoreboard, three-bucket CSAT, judge × CSAT × SME table, OfflineVsProductionScatter, Chapter heatmap, Judge confidence + NOT_JUDGABLE card.

### Phase 3 — Behavioural + Production Eval

5 behavioural signal cards, composite-vs-explicit CSAT chart, pattern detector, prompt-training feedback table. Production Eval got the sampling pipeline diagram, judge run health card, SME portal queue, self-learning outflow summary, and the full chakra_master_judge_test_5D v7 prompt rendered inline.

### Phase 4 — RuleBadge wiring + lint

Threshold-to-Slack badges on every metric card. Final lint + typecheck + production build (845 kB / 237 kB gzipped).

### Phase 5 — real Langfuse data layer

`scripts/fetch-langfuse.mjs` (run via `npm run lf:fetch`). 22 snapshot files in `src/data/snapshots/langfuse/`. New `data/source.ts` unified data layer with provenance metadata. New `<DataSourceBadge>` component with 5 states: LIVE / MB / MOCK / PENDING / STATIC.

### Phase 6 — judge dataset runs + offline scores

Discovered that real judge data lives in Langfuse already, just not on production traces — there are 19 dataset runs (across 8 golden datasets) with 6,380 final-score samples, 1,601 academic-correctness scores, 1,275 confusion-cell true-positives, etc. Wired:
- Judge accuracy panel on Quality (real)
- Judge run health on Production Eval (real, with confusion matrix)
- Per-tag rubric counts derived from `academic_issues` + `experience_issues` categorical scores
- Dataset runs ledger
- New `/trace` page with last 25 production traces

### Phase 7 — `lf:wire` runbook + cleanup

`scripts/wire-eval-rule.mjs` — dry-run runbook for wiring the Master Judge eval rule. Prints exact JSON payload + recipe. `--smoke` and `--apply` flags require explicit opt-in. README documents the workflow.

## 5. Honest findings the dashboard surfaces immediately

These are real numbers from the latest snapshot, visible in the UI:

1. **Judge ↔ SME band match: 41.6%** real (874 paired verdicts). KR target ≥ 85%. The dashboard shows this on the Pulse KPI strip with a red dot.
2. **Judge ↔ user agreement: 29.4%** real (991 dual-rated items). Similar gap to the target.
3. **Judge precision 95.5%, recall 72.8%, F1 82.6%.** When judge says FAIL it's almost always right; misses ~27% of real failures.
4. **162 judge crashes** from `'AzureChatOpenAI' object has no attribute 'chat'` — silent rot in the eval pipeline, surfaced with a warning tone.
5. **0 evaluation rules wired** despite Master Judge v7 + 29 evaluators existing — THE blocker.
6. **CSAT 93.85%** real (74,362 thumbs-up / 4,871 thumbs-down, Data Bible §5.6 convention). 1.54M queries / 30d, +6.6% week-over-week.
7. **Latency p95: 13.12s** real (last 7d avg). Target ≤ 8s. 64% over.
8. **A2 (misunderstood doubt) and A5 (incomplete answer) co-occur most** — `A2, A5` fires 229× in the offline judge runs. Maps directly onto the SME rubric.

## 6. The Raven AI / Metabase MCP plan

After the MVP shipped, a Slack DM with Aamir (DevOps) revealed:
- Native Metabase MCP at `metabase-prod.penpencil.co/api/mcp` is **OFF for security**.
- Aamir built **Raven AI** — a fork of OSS Metabase with text-to-SQL + tournament SQL selection + auto-repair, deployed at `metabase-raven-data.penpencil.co`. MCP endpoint at `/api/mcp`. Beta but live.
- Plan: replace the manual Metabase paste-in workflow with `npm run mb:fetch` that hits Raven MCP and writes the 8 query results into `src/data/snapshots/metabase/*.json` automatically. Phase-1 work ahead.

## 7. The Five Things to Ship Next

1. **Wire one Langfuse evaluation rule** firing chakra_master_judge_test_5D v7 on a 10% sample of production traces (~4h DS). Unlocks every judge column on the dashboard.
2. **Run query 02 in Metabase**, paste JSON (~5 min). Chapter heatmap goes live.
3. **Image-needed classifier** (gpt-5-nano, ~half day DS). Three-bucket CSAT third bucket lights up.
4. **SME XLSX → Langfuse score ingest job** (~1 day). Real-time judge-vs-SME gap measurement (currently 90d offline only).
5. **Fix the 162 Azure SDK crashes** in eval pipeline (~half day eng). Removes systematic noise from the confusion matrix.

## 8. Repo + run

- **GitHub**: https://github.com/build-with-dhiraj/ask-ai-eval-dashboard (private)
- **Local clone**: `/Users/pw/Downloads/ask-ai-eval-dashboard/`
- **Branch**: `cursor/ask-ai-eval-dashboard-mvp`

```bash
git clone https://github.com/build-with-dhiraj/ask-ai-eval-dashboard.git
cd ask-ai-eval-dashboard
git checkout cursor/ask-ai-eval-dashboard-mvp
npm install
# get .langfuse-env from Dhiraj (not in repo)
source ../.langfuse-env
npm run lf:fetch          # 22 snapshots, ~30s
npm run dev               # http://localhost:5173
npm run lf:wire           # see what's wired vs blocked
```

## 9. What's NOT in this repo (and where it lives)

- `.langfuse-env` — secrets, mode 600, in `Downloads/Context/PW app ASK AI product/`.
- The full Ask AI workspace (Slack archives, Confluence mirrors, product docs, design files, SME XLSX, etc.) — kept in `build-with-dhiraj/ask-ai-workspace-archive` (private, separate repo).
- Live Langfuse credentials, Metabase credentials, Raven MCP credentials — never in the repo.

## 10. Plan history

- v1 plan (8 pages) → too broad, deleted.
- v1.1 plan (4 pages, Musk-pass): [.cursor/plans/plan_1a23e640.plan.md](.cursor/plans/plan_1a23e640.plan.md) in the workspace dump.
- Raven MCP integration plan (Phase 1 ready).
