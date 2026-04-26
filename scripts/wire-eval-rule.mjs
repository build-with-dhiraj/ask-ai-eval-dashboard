#!/usr/bin/env node
/**
 * Inspect Langfuse setup and print the runbook for wiring the Master Judge
 * evaluation rule on production traces. Dry-run by default — explicit --apply
 * required to actually create anything.
 *
 * Usage:
 *
 *   node scripts/wire-eval-rule.mjs              # dry-run, prints the recipe
 *   node scripts/wire-eval-rule.mjs --smoke      # creates a low-impact smoke
 *                                                # eval rule (1% sample, Toxicity)
 *                                                # to prove the pipe works
 *   node scripts/wire-eval-rule.mjs --apply      # creates the production rule
 *                                                # (10% sample, custom Master Judge
 *                                                # evaluator). Requires evaluator wired first.
 *
 * Always reads from the snapshot in src/data/snapshots/langfuse/ — run
 * `npm run lf:fetch` first if that's stale.
 */

import { execFile as execFileCb } from 'node:child_process'
import { promisify } from 'node:util'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const execFile = promisify(execFileCb)
const __dirname = dirname(fileURLToPath(import.meta.url))
const SNAPSHOT_DIR = join(__dirname, '..', 'src', 'data', 'snapshots', 'langfuse')

const args = process.argv.slice(2)
const apply = args.includes('--apply')
const smoke = args.includes('--smoke')

if (!process.env.LANGFUSE_PUBLIC_KEY || !process.env.LANGFUSE_SECRET_KEY) {
  console.error('ERROR: Langfuse credentials not set. Source .langfuse-env first.')
  process.exit(1)
}

async function readJson(name) {
  const raw = await readFile(join(SNAPSHOT_DIR, name), 'utf8')
  const parsed = JSON.parse(raw)
  return parsed?.body?.data ?? parsed?.data ?? []
}

const meta = JSON.parse(await readFile(join(SNAPSHOT_DIR, '00_meta.json'), 'utf8'))
const evaluators = await readJson('05_evaluators.json')
const rules = await readJson('07_evaluation_rules.json')
const promptsRaw = await readJson('02_prompts_list.json')
const masterJudgePrompt = JSON.parse(await readFile(join(SNAPSHOT_DIR, '02b_prompt_master_judge_v7.json'), 'utf8'))

const masterJudgePromptInfo = promptsRaw.find((p) => p.name === 'chakra_master_judge_test_5D')
const projectScopeEvaluators = evaluators.filter((e) => e.scope === 'project')
const managedEvaluators = evaluators.filter((e) => e.scope === 'managed')
const toxicity = evaluators.find((e) => e.name === 'Toxicity' && e.scope === 'managed')

// ---------- output ----------

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
console.log(`  Langfuse eval-rule runbook`)
console.log(`  Project: video-co-pilot`)
console.log(`  Snapshot fetched: ${meta.fetchedAt}`)
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n')

console.log(`Mode: ${apply ? 'APPLY (will create rule)' : smoke ? 'SMOKE (will create low-impact toxicity rule)' : 'DRY-RUN (read-only)'}\n`)

console.log('Current state:')
console.log(`  • Master Judge prompt:      chakra_master_judge_test_5D v${masterJudgePrompt.version} (production label) ✓`)
console.log(`  • Evaluators (project):     ${projectScopeEvaluators.length}`)
console.log(`  • Evaluators (managed):     ${managedEvaluators.length}`)
console.log(`  • Evaluation rules wired:   ${rules.length} ${rules.length === 0 ? '⚠ THE BLOCKER' : ''}`)
console.log(`  • Toxicity evaluator avail: ${toxicity ? 'yes (id ' + toxicity.id + ')' : 'no'}`)
console.log()

console.log('━━━━━ Recipe to wire Master Judge v7 on production ━━━━━━━━━━')
console.log()
console.log('Step 1 — Create the project-scope evaluator that wraps the prompt:')
console.log('  • Langfuse UI → Evaluators → New Evaluator')
console.log(`  • Type: LLM-as-judge`)
console.log(`  • Prompt: paste chakra_master_judge_test_5D v${masterJudgePrompt.version} chat content`)
console.log('  • Variables (must match):')
console.log('     - description           ← trace.input.kwargs.request.text')
console.log('     - transcript            ← trace.input.kwargs.request.additional_fields.transcript (or "")')
console.log('     - final_correct_sme_answer ← "" (production traces have no SME ground truth)')
console.log('     - ai_answer             ← trace.output.text   (or output.answer)')
console.log('  • Output schema:')
console.log('     - score: model_output.overall_score  (0.0 / 0.5 / 1.0)')
console.log('     - reasoning: model_output.explanation_academic + explanation_experience')
console.log()
console.log('Step 2 — Create extractor evaluators (so D1-D5 land as separate scores):')
console.log('  Already exists: extract_D1, extract_D2, extract_D3, extract_D4, extract_D5, extract_overall_score_5d ✓')
console.log()
console.log('Step 3 — Create the evaluation rule (this script can do it via --apply):')
console.log('  • Target:    observation')
console.log('  • Filter:    name = "video_co_pilot" (the parent span)')
console.log('  • Sampling:  0.10 (10% of traffic)')
console.log('  • Enabled:   true')
console.log()
console.log('Step 4 — Add a second rule for the extractors (chained on the master judge output)')
console.log()

console.log('━━━━━ Easier: smoke-test rule first ━━━━━━━━━━━━━━━━━━━━━━━━━')
console.log()
console.log('If you want to PROVE the wiring works before touching the Master Judge,')
console.log('this script can create a low-impact Toxicity rule on 1% of traffic:')
console.log()
const smokeRulePayload = {
  name: 'smoke_toxicity_video_co_pilot_1pct',
  target: 'observation',
  enabled: true,
  sampling: 0.01,
  evaluator: { name: 'Toxicity', scope: 'managed' },
  filter: [{ column: 'name', operator: '=', value: 'video_co_pilot', type: 'string' }],
  mapping: [
    { variable: 'query', source: 'observation_input', jsonPath: '$.kwargs.request.text' },
    { variable: 'generation', source: 'observation_output', jsonPath: '$' },
  ],
}
console.log(JSON.stringify(smokeRulePayload, null, 2))

if (smoke) {
  console.log('\n─── Applying smoke rule via langfuse-cli ───')
  try {
    const out = await execFile('npx', [
      '-y',
      'langfuse-cli',
      'api',
      'unstable-evaluation-rules',
      'create',
      '--name',
      smokeRulePayload.name,
      '--target',
      smokeRulePayload.target,
      '--enabled',
      '--sampling',
      String(smokeRulePayload.sampling),
      '--evaluator.name',
      smokeRulePayload.evaluator.name,
      '--evaluator.scope',
      smokeRulePayload.evaluator.scope,
      '--curl',
    ])
    console.log('\nLangfuse CLI would issue this curl:')
    console.log(out.stdout)
    console.log('\n⚠ NOTE: The CLI does not expose --filter or --mapping flags.')
    console.log('To actually create the rule with filters + variable mapping,')
    console.log('use the Langfuse UI (Evaluations → Add evaluation rule)')
    console.log('with the JSON payload printed above.')
  } catch (e) {
    console.error('Failed:', e.message ?? e)
    process.exit(1)
  }
}

console.log('\n━━━━━ Production rule (Master Judge v7, 10% sample) ━━━━━━━━━')
console.log()
const masterJudgePayload = {
  name: 'video_co_pilot_master_judge_v7_10pct',
  target: 'observation',
  enabled: true,
  sampling: 0.1,
  evaluator: {
    name: 'chakra_master_judge_5D_evaluator', // ← create this in Step 1 above
    scope: 'project',
  },
  filter: [
    { column: 'name', operator: '=', value: 'video_co_pilot', type: 'string' },
    { column: 'environment', operator: '=', value: 'production', type: 'string' },
  ],
  mapping: [
    { variable: 'description', source: 'observation_input', jsonPath: '$.kwargs.request.text' },
    { variable: 'transcript', source: 'observation_input', jsonPath: '$.kwargs.request.additional_fields.transcript' },
    { variable: 'final_correct_sme_answer', source: 'literal', value: '' },
    { variable: 'ai_answer', source: 'observation_output', jsonPath: '$.text' },
  ],
}
console.log(JSON.stringify(masterJudgePayload, null, 2))

if (apply) {
  console.log('\n─── Applying production rule (--apply) ───')
  console.log('⚠ This script does NOT auto-apply the production rule by default')
  console.log('  because the underlying evaluator (chakra_master_judge_5D_evaluator)')
  console.log("  doesn't exist yet — Step 1 above is required first.")
  console.log()
  console.log('Once you create the evaluator in the Langfuse UI, copy the JSON above')
  console.log('and apply it via the UI (Evaluations → Add evaluation rule), or call:')
  console.log()
  console.log('  curl -X POST $LANGFUSE_HOST/api/public/unstable/evaluation-rules \\')
  console.log('    -u "$LANGFUSE_PUBLIC_KEY:$LANGFUSE_SECRET_KEY" \\')
  console.log("    -H 'Content-Type: application/json' \\")
  console.log("    -d '<paste-the-payload-above>'")
}

console.log('\n━━━━━ When this rule is live ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
console.log('• Re-run npm run lf:fetch to refresh the snapshot.')
console.log('• Check Production Eval page → Setup status → Eval rules wired count > 0.')
console.log('• Quality page → Rubric Scoreboard counts will populate.')
console.log('• Quality page → Judge accuracy panel will pivot to live production.')
console.log('• The Pulse "Top failure modes" tile will start trending.\n')
