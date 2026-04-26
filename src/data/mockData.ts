/**
 * Mock data for the Ask AI eval dashboard prototype.
 * Numbers anchored to actual production analysis from Q0-Q7 + Langfuse + Data Bible
 * (see Evals via Metabase/WHAT_CAN_WE_EVALUATE.md and NO_IMAGE_URL_ANALYSIS.md).
 *
 * The locked SME rubric (5 axial × 17 tags × 3 bands) is the spine — see `rubricBreakdown`
 * and the source CSV at PW APP-Ask AI-EVALUATION-AI Evaluation_ New SOP + Rubric - Final (3).csv
 */

export type Trend = 'up' | 'down' | 'flat'
export type StatusColor = 'green' | 'yellow' | 'red'
export type Layer = 'engineering' | 'behavioural' | 'quality' | 'production-eval' | 'models' | 'experiments' | 'research'

export type KPI = {
  id: string
  label: string
  value: string
  numericValue: number
  unit?: string
  delta?: number
  trend?: Trend
  status?: StatusColor
  target?: string
  hint?: string
  sparkline?: number[]
  layer?: Layer
  ruleId?: string
}

export type DailyPoint = {
  date: string
  csat: number
  csatRated: number
  latencyP95: number
  costPerDoubt: number
  totalQueries: number
  defectRate: number
  judgeAcademicPass?: number
  judgeExperiencePass?: number
  compositeSatisfaction?: number
}

export type ChapterRow = {
  subject: string
  chapter: string
  ratings: number
  csat: number
  judgePass?: number
  smePass?: number
  trend: Trend
}

export type ModelRow = {
  model: string
  totalQueries: number
  csat: number
  downvotePct: number
  annotatedPct: number
  micPct: number
  avgProcessingS: number
  avgStreamStartS: number
  costPerDoubt: number
  status: StatusColor
}

export type Trace = {
  id: string
  timestamp: string
  user: string
  batch: string
  chapter: string
  question: string
  answer: string
  csat: 'up' | 'down' | 'none'
  judgeAcademic?: 0 | 1
  judgeExperience?: 0 | 1
  judgeOverall?: 'PASS' | 'NEUTRAL' | 'FAIL'
  smeVerdict?: 'PASS' | 'NEUTRAL' | 'FAIL'
  smeFailureCode?: string
  latencyProcessingS: number
  costRupees: number
  hasImage: boolean
  imageNeeded: boolean
  mode: 'mic' | 'text'
  isLive: boolean
  afterClassEnd?: boolean
  model: string
}

export type Anomaly = {
  id: string
  detectedAt: string
  severity: 'high' | 'med' | 'low'
  metric: string
  description: string
  surface: string
  delta: string
  layer?: Layer
}

// ---------- Locked SME rubric (5 axial × 17 tags × 3 bands) ----------
// Source: PW APP-Ask AI-EVALUATION-AI Evaluation_ New SOP + Rubric - Final (3).csv

export type RubricBucket = 'Academic' | 'Experience'
export type RubricBand = 'PASS' | 'NEUTRAL' | 'FAIL'
export type RubricAxial =
  | 'Academic Correctness'
  | 'Intent Binding'
  | 'Presentation & Formatting'
  | 'Pedagogical Fit'
  | 'Look & Feel'

export type RubricTag = {
  axial: RubricAxial
  bucket: RubricBucket
  code: string
  name: string
  prompt: string
  band: RubricBand
  count7d: number
  baseline7d: number
  trend: Trend
}

export const rubricBreakdown: RubricTag[] = [
  // Academic Correctness (5 tags) — academic bucket; if ANY of these triggers, band = FAIL
  {
    axial: 'Academic Correctness',
    bucket: 'Academic',
    code: 'A1',
    name: 'Conceptual error',
    prompt: 'Kya koi concept galat hai?',
    band: 'FAIL',
    count7d: 412,
    baseline7d: 380,
    trend: 'up',
  },
  {
    axial: 'Academic Correctness',
    bucket: 'Academic',
    code: 'A2',
    name: 'Misunderstood doubt',
    prompt: 'Kya AI ne student ka actual doubt galat samjha?',
    band: 'FAIL',
    count7d: 381,
    baseline7d: 290,
    trend: 'up',
  },
  {
    axial: 'Academic Correctness',
    bucket: 'Academic',
    code: 'A3',
    name: 'Wrong OCR',
    prompt: 'Values, numbers, symbols, equations galat read hue hain?',
    band: 'FAIL',
    count7d: 144,
    baseline7d: 160,
    trend: 'down',
  },
  {
    axial: 'Academic Correctness',
    bucket: 'Academic',
    code: 'A4',
    name: 'Calculation error',
    prompt: 'Kya koi calculation / arithmetic mistake hai?',
    band: 'FAIL',
    count7d: 217,
    baseline7d: 230,
    trend: 'flat',
  },
  {
    axial: 'Academic Correctness',
    bucket: 'Academic',
    code: 'A5',
    name: 'Answer incomplete (crucial part missing)',
    prompt: 'Kya major important steps/points missing hain?',
    band: 'FAIL',
    count7d: 296,
    baseline7d: 280,
    trend: 'flat',
  },

  // Intent Binding (1 tag) — experience bucket; if academic ok but this fires → NEUTRAL
  {
    axial: 'Intent Binding',
    bucket: 'Experience',
    code: 'I1',
    name: 'Ambiguous student query',
    prompt: 'Kya student ka doubt unclear / 2+ meaning wala hai?',
    band: 'NEUTRAL',
    count7d: 318,
    baseline7d: 290,
    trend: 'up',
  },

  // Presentation & Formatting (4 tags) — experience bucket → NEUTRAL when academic ok
  {
    axial: 'Presentation & Formatting',
    bucket: 'Experience',
    code: 'F1',
    name: 'Equation unreadable',
    prompt: 'Kya equations/formulas broken ya unreadable hain?',
    band: 'NEUTRAL',
    count7d: 184,
    baseline7d: 210,
    trend: 'down',
  },
  {
    axial: 'Presentation & Formatting',
    bucket: 'Experience',
    code: 'F2',
    name: 'Steps not structured',
    prompt: 'Kya steps clear order/structure me nahi hain?',
    band: 'NEUTRAL',
    count7d: 95,
    baseline7d: 110,
    trend: 'down',
  },
  {
    axial: 'Presentation & Formatting',
    bucket: 'Experience',
    code: 'F3',
    name: 'Symbols corrupted',
    prompt: 'Kya symbols/characters wrong dikh rahe hain?',
    band: 'NEUTRAL',
    count7d: 41,
    baseline7d: 38,
    trend: 'flat',
  },
  {
    axial: 'Presentation & Formatting',
    bucket: 'Experience',
    code: 'F4',
    name: 'Chemistry notation broken',
    prompt: 'Chemical formula / reaction notation galat ya broken hai?',
    band: 'NEUTRAL',
    count7d: 23,
    baseline7d: 30,
    trend: 'down',
  },

  // Pedagogical Fit (4 tags) — experience bucket → NEUTRAL when academic ok
  {
    axial: 'Pedagogical Fit',
    bucket: 'Experience',
    code: 'P1',
    name: "Too advanced for student's level",
    prompt: 'Kya explanation student level ke hisaab se too hard hai?',
    band: 'NEUTRAL',
    count7d: 78,
    baseline7d: 70,
    trend: 'up',
  },
  {
    axial: 'Pedagogical Fit',
    bucket: 'Experience',
    code: 'P2',
    name: "Too basic for student's level",
    prompt: 'Kya explanation student level ke hisaab se too basic hai?',
    band: 'NEUTRAL',
    count7d: 52,
    baseline7d: 60,
    trend: 'down',
  },
  {
    axial: 'Pedagogical Fit',
    bucket: 'Experience',
    code: 'P3',
    name: 'No answer upfront',
    prompt: 'Kya direct answer start me clear nahi hai?',
    band: 'NEUTRAL',
    count7d: 167,
    baseline7d: 145,
    trend: 'up',
  },
  {
    axial: 'Pedagogical Fit',
    bucket: 'Experience',
    code: 'P4',
    name: 'No clarification asked',
    prompt: 'Doubt unclear tha — AI ne clarification question nahi poocha?',
    band: 'NEUTRAL',
    count7d: 89,
    baseline7d: 80,
    trend: 'up',
  },

  // Look & Feel (3 tags) — experience bucket → NEUTRAL when academic ok
  {
    axial: 'Look & Feel',
    bucket: 'Experience',
    code: 'L1',
    name: 'Too long / verbose',
    prompt: 'Kya answer unnecessary lamba ya repetitive hai?',
    band: 'NEUTRAL',
    count7d: 502,
    baseline7d: 410,
    trend: 'up',
  },
  {
    axial: 'Look & Feel',
    bucket: 'Experience',
    code: 'L2',
    name: 'Minor details missing (too short)',
    prompt: 'Answer is fine but minor details are missing?',
    band: 'NEUTRAL',
    count7d: 134,
    baseline7d: 140,
    trend: 'flat',
  },
  {
    axial: 'Look & Feel',
    bucket: 'Experience',
    code: 'L3',
    name: 'Tone & naturalness issue',
    prompt: 'Kya tone robotic / rude / teacher-jaisa nahi lagta?',
    band: 'NEUTRAL',
    count7d: 71,
    baseline7d: 75,
    trend: 'flat',
  },
]

export const rubricAxials: RubricAxial[] = [
  'Academic Correctness',
  'Intent Binding',
  'Presentation & Formatting',
  'Pedagogical Fit',
  'Look & Feel',
]

// ---------- Alert rules + events (threshold-to-Slack) ----------

export type AlertSeverity = 'low' | 'med' | 'high'

export type AlertRule = {
  id: string
  layer: Layer
  metric: string
  threshold: string
  severity: AlertSeverity
  channel: string
  owner: string
  lastFiredAt: string | null
  fireCount7d: number
  description: string
}

export const alertRules: AlertRule[] = [
  {
    id: 'rule-csat-academic',
    layer: 'quality',
    metric: 'Academic CSAT (chapter)',
    threshold: '< 88% for 24h',
    severity: 'high',
    channel: '#chakra-ai-product-ds',
    owner: '@deepesh',
    lastFiredAt: '2026-04-25T07:42:00+05:30',
    fireCount7d: 4,
    description: 'Chapter-level academic CSAT drops below the kill-switch threshold for a full day.',
  },
  {
    id: 'rule-judge-sme-agreement',
    layer: 'quality',
    metric: 'Judge–SME agreement',
    threshold: '< 85% for 7d',
    severity: 'high',
    channel: '#chakra-ai-product-ds',
    owner: '@naresh',
    lastFiredAt: '2026-04-23T18:10:00+05:30',
    fireCount7d: 1,
    description: 'Master Judge disagreeing with SMEs more than 15% over a week. Calibrate or rotate judge family.',
  },
  {
    id: 'rule-offline-prod-gap',
    layer: 'quality',
    metric: 'Offline-vs-prod gap (chapter, model)',
    threshold: '> 15pp',
    severity: 'med',
    channel: '#chakra-ai-product-ds',
    owner: '@anshik',
    lastFiredAt: '2026-04-24T22:05:00+05:30',
    fireCount7d: 2,
    description: 'Golden-data accuracy and production CSAT diverge by more than 15pp — silent-fail signal.',
  },
  {
    id: 'rule-rubric-tag-spike',
    layer: 'quality',
    metric: 'Rubric tag spike (any of 17)',
    threshold: '> 2× baseline for 6h',
    severity: 'med',
    channel: '#chakra-ai-product-ds',
    owner: '@dhiraj',
    lastFiredAt: '2026-04-25T11:18:00+05:30',
    fireCount7d: 6,
    description: 'Any of the 17 SME rubric tags spikes ≥2× its 7-day baseline. Currently firing on L1 (verbosity).',
  },
  {
    id: 'rule-stt-deleted',
    layer: 'behavioural',
    metric: 'STT-deleted-pre-send rate',
    threshold: '> 8% for 6h',
    severity: 'med',
    channel: '#chakra-ai-product-ds',
    owner: '@dhiraj',
    lastFiredAt: '2026-04-25T05:33:00+05:30',
    fireCount7d: 3,
    description: 'Students recording with mic, then deleting before send. STT quality / mic confidence proxy.',
  },
  {
    id: 'rule-followup-30s',
    layer: 'behavioural',
    metric: 'Follow-up-within-30s rate',
    threshold: '> 12% on chapter',
    severity: 'low',
    channel: '#chakra-ai-product-ds',
    owner: '@hemant',
    lastFiredAt: '2026-04-24T14:20:00+05:30',
    fireCount7d: 2,
    description: 'High follow-up rate within 30s of the answer = silent dissatisfaction proxy.',
  },
  {
    id: 'rule-not-judgable',
    layer: 'production-eval',
    metric: 'Judge NOT_JUDGABLE rate',
    threshold: '> 8% for 1d',
    severity: 'med',
    channel: '#chakra-ai-product-ds',
    owner: '@garima',
    lastFiredAt: '2026-04-23T09:00:00+05:30',
    fireCount7d: 1,
    description: 'Master Judge marking too many traces as not judgable. Drives SME workload.',
  },
  {
    id: 'rule-sme-queue',
    layer: 'production-eval',
    metric: 'SME queue oldest pending',
    threshold: '> 24h',
    severity: 'high',
    channel: '#chakra-ai-product-ds',
    owner: '@garima',
    lastFiredAt: '2026-04-25T01:30:00+05:30',
    fireCount7d: 5,
    description: 'SME portal SLA breach. CEO-mandated TAT for downvote routing is 12-24h.',
  },
  {
    id: 'rule-sampling-stalled',
    layer: 'production-eval',
    metric: 'Sampling rule firing rate',
    threshold: 'event-driven',
    severity: 'high',
    channel: '#chakra-ai-product-ds',
    owner: '@satyam',
    lastFiredAt: null,
    fireCount7d: 0,
    description: 'Langfuse evaluation rule for the Master Judge stops firing for > 1h.',
  },
  {
    id: 'rule-latency-p95',
    layer: 'engineering',
    metric: 'Latency p95',
    threshold: '> 12s for 30 min',
    severity: 'high',
    channel: '#chakra-ai-product-ds',
    owner: '@satyam',
    lastFiredAt: '2026-04-25T10:15:00+05:30',
    fireCount7d: 9,
    description: 'AMJ target ≤ 8s. Currently violating 54% over.',
  },
  {
    id: 'rule-image-missing',
    layer: 'engineering',
    metric: 'Image-URL missing rate (live + mic)',
    threshold: '> 2% for 1h',
    severity: 'med',
    channel: '#chakra-ai-product-ds',
    owner: '@ankita',
    lastFiredAt: '2026-04-22T19:40:00+05:30',
    fireCount7d: 1,
    description: 'Image capture failing on live + mic surfaces. Honest defect rate, not the 1% headline.',
  },
  {
    id: 'rule-new-model',
    layer: 'models',
    metric: 'New-model CSAT vs incumbent',
    threshold: '< incumbent − 1pp',
    severity: 'high',
    channel: '#chakra-ai-product-ds',
    owner: '@ajay',
    lastFiredAt: '2026-04-22T15:00:00+05:30',
    fireCount7d: 1,
    description: 'gpt-5.2 candidate trailing gpt-4.1 incumbent by > 1pp CSAT. Hold ramp.',
  },
]

export type AlertEvent = {
  id: string
  ruleId: string
  firedAt: string
  value: string
  threshold: string
  status: 'open' | 'acked' | 'resolved'
  surface: string
  slackPermalink: string
}

export const alertEvents: AlertEvent[] = [
  {
    id: 'ev-1',
    ruleId: 'rule-rubric-tag-spike',
    firedAt: '2026-04-25T11:18:00+05:30',
    value: 'L1 (Too long) 502 / 7d, 1.22× baseline rolling 6h',
    threshold: '> 2× baseline for 6h',
    status: 'open',
    surface: 'OTT · Lakshya JEE 2027',
    slackPermalink: 'https://pwapp.slack.com/archives/C08CHAKRA/p1745559480',
  },
  {
    id: 'ev-2',
    ruleId: 'rule-latency-p95',
    firedAt: '2026-04-25T10:15:00+05:30',
    value: '12.34s',
    threshold: '> 12s for 30 min',
    status: 'open',
    surface: 'All',
    slackPermalink: 'https://pwapp.slack.com/archives/C08CHAKRA/p1745555700',
  },
  {
    id: 'ev-3',
    ruleId: 'rule-csat-academic',
    firedAt: '2026-04-25T07:42:00+05:30',
    value: '87.2% (Matrices and Determinants)',
    threshold: '< 88% for 24h',
    status: 'acked',
    surface: 'Maths · Lakshya JEE 2027',
    slackPermalink: 'https://pwapp.slack.com/archives/C08CHAKRA/p1745545920',
  },
  {
    id: 'ev-4',
    ruleId: 'rule-stt-deleted',
    firedAt: '2026-04-25T05:33:00+05:30',
    value: '11.4% / 6h rolling',
    threshold: '> 8% for 6h',
    status: 'acked',
    surface: 'Mobile · Live',
    slackPermalink: 'https://pwapp.slack.com/archives/C08CHAKRA/p1745538180',
  },
  {
    id: 'ev-5',
    ruleId: 'rule-sme-queue',
    firedAt: '2026-04-25T01:30:00+05:30',
    value: '28h oldest pending (Plant Kingdom)',
    threshold: '> 24h',
    status: 'open',
    surface: 'SME portal · Botany',
    slackPermalink: 'https://pwapp.slack.com/archives/C08CHAKRA/p1745523600',
  },
  {
    id: 'ev-6',
    ruleId: 'rule-offline-prod-gap',
    firedAt: '2026-04-24T22:05:00+05:30',
    value: '+18.2pp (gemini-3-flash · Matrices)',
    threshold: '> 15pp',
    status: 'open',
    surface: 'Offline run vs prod',
    slackPermalink: 'https://pwapp.slack.com/archives/C08CHAKRA/p1745510700',
  },
  {
    id: 'ev-7',
    ruleId: 'rule-followup-30s',
    firedAt: '2026-04-24T14:20:00+05:30',
    value: '14.8% (Light - Reflection)',
    threshold: '> 12% on chapter',
    status: 'resolved',
    surface: 'Udaan 2027 · Class 10',
    slackPermalink: 'https://pwapp.slack.com/archives/C08CHAKRA/p1745482800',
  },
  {
    id: 'ev-8',
    ruleId: 'rule-rubric-tag-spike',
    firedAt: '2026-04-24T11:00:00+05:30',
    value: 'P3 (No answer upfront) 1.6× baseline',
    threshold: '> 2× baseline for 6h',
    status: 'resolved',
    surface: 'Maths',
    slackPermalink: 'https://pwapp.slack.com/archives/C08CHAKRA/p1745470800',
  },
  {
    id: 'ev-9',
    ruleId: 'rule-latency-p95',
    firedAt: '2026-04-24T08:30:00+05:30',
    value: '12.61s',
    threshold: '> 12s for 30 min',
    status: 'resolved',
    surface: 'gpt-4.1',
    slackPermalink: 'https://pwapp.slack.com/archives/C08CHAKRA/p1745461800',
  },
  {
    id: 'ev-10',
    ruleId: 'rule-judge-sme-agreement',
    firedAt: '2026-04-23T18:10:00+05:30',
    value: '83.1% / 7d',
    threshold: '< 85% for 7d',
    status: 'acked',
    surface: 'Master Judge v7',
    slackPermalink: 'https://pwapp.slack.com/archives/C08CHAKRA/p1745410800',
  },
  {
    id: 'ev-11',
    ruleId: 'rule-not-judgable',
    firedAt: '2026-04-23T09:00:00+05:30',
    value: '8.6% / 1d',
    threshold: '> 8% for 1d',
    status: 'resolved',
    surface: 'Master Judge v7',
    slackPermalink: 'https://pwapp.slack.com/archives/C08CHAKRA/p1745377800',
  },
  {
    id: 'ev-12',
    ruleId: 'rule-image-missing',
    firedAt: '2026-04-22T19:40:00+05:30',
    value: '2.4% (live + mic)',
    threshold: '> 2% for 1h',
    status: 'resolved',
    surface: 'Mobile · Live + Mic',
    slackPermalink: 'https://pwapp.slack.com/archives/C08CHAKRA/p1745332200',
  },
  {
    id: 'ev-13',
    ruleId: 'rule-new-model',
    firedAt: '2026-04-22T15:00:00+05:30',
    value: 'gpt-5.2 90.4% vs gpt-4.1 94.3%',
    threshold: '< incumbent − 1pp',
    status: 'open',
    surface: 'Experiments · gpt-5.2',
    slackPermalink: 'https://pwapp.slack.com/archives/C08CHAKRA/p1745316000',
  },
  {
    id: 'ev-14',
    ruleId: 'rule-sme-queue',
    firedAt: '2026-04-22T11:30:00+05:30',
    value: '26h oldest pending',
    threshold: '> 24h',
    status: 'resolved',
    surface: 'SME portal · Maths',
    slackPermalink: 'https://pwapp.slack.com/archives/C08CHAKRA/p1745303400',
  },
  {
    id: 'ev-15',
    ruleId: 'rule-rubric-tag-spike',
    firedAt: '2026-04-22T08:15:00+05:30',
    value: 'A2 (Misunderstood doubt) 2.1× baseline',
    threshold: '> 2× baseline for 6h',
    status: 'resolved',
    surface: 'Organic Chem',
    slackPermalink: 'https://pwapp.slack.com/archives/C08CHAKRA/p1745291700',
  },
  {
    id: 'ev-16',
    ruleId: 'rule-latency-p95',
    firedAt: '2026-04-22T03:00:00+05:30',
    value: '13.20s',
    threshold: '> 12s for 30 min',
    status: 'resolved',
    surface: 'gpt-4.1',
    slackPermalink: 'https://pwapp.slack.com/archives/C08CHAKRA/p1745272800',
  },
]

// ---------- Behavioural signals ----------

export type BehaviouralSignal = {
  id: string
  name: string
  oneLiner: string
  feEventName: string
  currentRate: number
  baselineRate: number
  trend: Trend
  status: StatusColor
  mostAffectedChapter: string
  linkedRubricTag: { code: string; name: string }
  ruleId?: string
  sparkline: number[]
}

export const behaviouralSignals: BehaviouralSignal[] = [
  {
    id: 'beh-stt-deleted',
    name: 'STT-recorded-then-deleted',
    oneLiner: 'Student records with mic, then taps delete before sending — STT quality / confidence proxy.',
    feEventName: 'ask_ai_stt_recorded_deleted',
    currentRate: 11.4,
    baselineRate: 7.2,
    trend: 'up',
    status: 'red',
    mostAffectedChapter: 'Lakshya JEE 2027 · Maths',
    linkedRubricTag: { code: 'I1', name: 'Ambiguous student query' },
    ruleId: 'rule-stt-deleted',
    sparkline: gen(30, 6, 12, 'up'),
  },
  {
    id: 'beh-followup-30s',
    name: 'Follow-up-within-30s',
    oneLiner: 'Student fires another query within 30s of the previous answer — silent dissatisfaction proxy.',
    feEventName: 'ask_ai_followup_within_30s',
    currentRate: 14.8,
    baselineRate: 10.4,
    trend: 'up',
    status: 'yellow',
    mostAffectedChapter: 'Udaan 2027 · Light - Reflection',
    linkedRubricTag: { code: 'A5', name: 'Answer incomplete (crucial)' },
    ruleId: 'rule-followup-30s',
    sparkline: gen(30, 9, 16, 'up'),
  },
  {
    id: 'beh-retry-annotation',
    name: 'Retry-with-annotation',
    oneLiner: 'Student re-asks the same query but adds an annotation — implies the first answer missed the slide context.',
    feEventName: 'ask_ai_retry_with_annotation',
    currentRate: 4.6,
    baselineRate: 3.1,
    trend: 'up',
    status: 'yellow',
    mostAffectedChapter: 'Organic Chem · Alcohols, Phenols, Ethers',
    linkedRubricTag: { code: 'A2', name: 'Misunderstood doubt' },
    sparkline: gen(30, 2.5, 5.2, 'up'),
  },
  {
    id: 'beh-tts-muted',
    name: 'TTS-played-then-muted',
    oneLiner: 'TTS auto-plays then student mutes within 5s — voice quality or volume mismatch proxy.',
    feEventName: 'ask_ai_tts_muted_5s',
    currentRate: 6.3,
    baselineRate: 5.8,
    trend: 'flat',
    status: 'green',
    mostAffectedChapter: 'Plant Kingdom (Botany)',
    linkedRubricTag: { code: 'L3', name: 'Tone & naturalness issue' },
    sparkline: gen(30, 5, 7, 'flat'),
  },
  {
    id: 'beh-session-abandoned',
    name: 'Session-abandoned-mid-stream',
    oneLiner: "Student leaves the screen while the answer is still streaming — couldn't wait or didn't trust it.",
    feEventName: 'ask_ai_session_abandoned_mid_stream',
    currentRate: 3.1,
    baselineRate: 2.7,
    trend: 'flat',
    status: 'green',
    mostAffectedChapter: 'Lakshya NEET 2027 · Human Physiology',
    linkedRubricTag: { code: 'L1', name: 'Too long / verbose' },
    sparkline: gen(30, 2.4, 3.6, 'flat'),
  },
]

// ---------- Behavioural prompt-training feedback ----------

export type PromptTrainingEntry = {
  id: string
  date: string
  signal: string
  signalCode?: string
  promptChange: string
  deployedBy: string
  accuracyDelta: number
  csatDelta: number
}

export const promptTrainingFeedback: PromptTrainingEntry[] = [
  {
    id: 'pt-1',
    date: '2026-04-22',
    signal: 'L1 verbosity spike (502 / 7d)',
    signalCode: 'L1',
    promptChange: 'Tightened response length policy from 180 → 110 word target; explicit "no recap" rule.',
    deployedBy: '@anshik',
    accuracyDelta: 0.0,
    csatDelta: +0.6,
  },
  {
    id: 'pt-2',
    date: '2026-04-18',
    signal: 'STT-deleted spike on Maths',
    signalCode: 'beh-stt-deleted',
    promptChange: 'Added "if STT looks ambiguous, rephrase the question back before answering" instruction.',
    deployedBy: '@deepesh',
    accuracyDelta: +0.4,
    csatDelta: +0.2,
  },
  {
    id: 'pt-3',
    date: '2026-04-12',
    signal: 'P3 (no answer upfront) trending up',
    signalCode: 'P3',
    promptChange: 'Reordered template — direct answer first sentence, then steps. Removed warm-opener gating.',
    deployedBy: '@naresh',
    accuracyDelta: 0.0,
    csatDelta: +0.9,
  },
  {
    id: 'pt-4',
    date: '2026-04-04',
    signal: 'Retry-with-annotation rate climbing',
    signalCode: 'beh-retry-annotation',
    promptChange: 'Strengthened slide-grounding hint — explicit "use the annotated region" line.',
    deployedBy: '@dhiraj',
    accuracyDelta: +0.8,
    csatDelta: +0.5,
  },
]

// ---------- Offline (golden) vs production CSAT ----------

export type OfflineVsProductionRow = {
  model: string
  chapter: string
  goldenAccuracy: number
  productionCsat: number
  ratings: number
  gap: number // golden − prod, positive = silent fail
}

export const offlineVsProduction: OfflineVsProductionRow[] = [
  { model: 'gpt-4.1', chapter: 'Matrices and Determinants', goldenAccuracy: 95.2, productionCsat: 89.5, ratings: 2780, gap: 5.7 },
  { model: 'gpt-4.1', chapter: 'Electrostatics', goldenAccuracy: 96.0, productionCsat: 94.2, ratings: 7648, gap: 1.8 },
  { model: 'gpt-4.1', chapter: 'Plant Kingdom', goldenAccuracy: 94.5, productionCsat: 92.9, ratings: 2140, gap: 1.6 },
  { model: 'gpt-4.1', chapter: 'Human Physiology', goldenAccuracy: 95.8, productionCsat: 93.5, ratings: 3220, gap: 2.3 },
  { model: 'gpt-4.1', chapter: 'Solutions', goldenAccuracy: 94.1, productionCsat: 93.9, ratings: 6729, gap: 0.2 },
  { model: 'gemini-3-flash-preview', chapter: 'Matrices and Determinants', goldenAccuracy: 96.1, productionCsat: 77.9, ratings: 410, gap: 18.2 },
  { model: 'gemini-3-flash-preview', chapter: 'Alcohols, Phenols, Ethers', goldenAccuracy: 93.4, productionCsat: 91.2, ratings: 3405, gap: 2.2 },
  { model: 'gemini-3-flash-preview', chapter: 'Differential Equations', goldenAccuracy: 92.8, productionCsat: 91.0, ratings: 1460, gap: 1.8 },
  { model: 'gemini-3-flash-preview', chapter: 'Physical World and Measurement', goldenAccuracy: 91.5, productionCsat: 92.5, ratings: 1892, gap: -1.0 },
  { model: 'gpt-5.2', chapter: 'Matrices and Determinants', goldenAccuracy: 94.0, productionCsat: 84.5, ratings: 360, gap: 9.5 },
  { model: 'gpt-5.2', chapter: 'Plant Kingdom', goldenAccuracy: 92.3, productionCsat: 90.0, ratings: 290, gap: 2.3 },
]

// ---------- Production eval — sample run health ----------

export type SampleRunStatus = {
  windowHours: number
  upvotedSampled: number
  downvotedSampled: number
  noVoteSampled: number
  judgeAgreed: number
  judgeDisagreed: number
  notJudgable: number
  pending: number
  smeAudited: number
}

export const sampleRunStatus: SampleRunStatus = {
  windowHours: 24,
  upvotedSampled: 6_120,
  downvotedSampled: 1_412,
  noVoteSampled: 8_540,
  judgeAgreed: 13_240,
  judgeDisagreed: 1_490,
  notJudgable: 941,
  pending: 401,
  smeAudited: 142,
}

// ---------- SME portal queue ----------

export type SmeQueueRow = {
  chapter: string
  subject: string
  samplesPending: number
  smeAssigned: string
  oldestPendingHours: number
  tatTargetHours: number
  status: StatusColor
}

export const smeQueue: SmeQueueRow[] = [
  { chapter: 'Plant Kingdom', subject: 'Botany', samplesPending: 38, smeAssigned: 'Dr. Meera S.', oldestPendingHours: 28, tatTargetHours: 24, status: 'red' },
  { chapter: 'Matrices and Determinants', subject: 'Maths', samplesPending: 47, smeAssigned: 'Akhil P.', oldestPendingHours: 22, tatTargetHours: 24, status: 'yellow' },
  { chapter: 'Light - Reflection and Refraction', subject: 'Physics', samplesPending: 19, smeAssigned: 'Suresh M.', oldestPendingHours: 14, tatTargetHours: 24, status: 'green' },
  { chapter: 'Alcohols, Phenols, Ethers', subject: 'Org Chem', samplesPending: 31, smeAssigned: 'Dr. Kavya N.', oldestPendingHours: 17, tatTargetHours: 24, status: 'green' },
  { chapter: 'Human Physiology', subject: 'Zoology', samplesPending: 22, smeAssigned: 'Dr. Anil R.', oldestPendingHours: 9, tatTargetHours: 24, status: 'green' },
  { chapter: 'Solutions', subject: 'Phys Chem', samplesPending: 25, smeAssigned: 'Pooja D.', oldestPendingHours: 11, tatTargetHours: 24, status: 'green' },
  { chapter: 'Differential Equations', subject: 'Maths', samplesPending: 14, smeAssigned: 'Akhil P.', oldestPendingHours: 6, tatTargetHours: 24, status: 'green' },
  { chapter: 'Electrostatics', subject: 'Physics', samplesPending: 12, smeAssigned: 'Suresh M.', oldestPendingHours: 4, tatTargetHours: 24, status: 'green' },
]

// ---------- Self-learning loop outflow ----------

export const selfLearningOutflow = {
  windowDays: 7,
  smeVerdicts: 142,
  promptPatchesProposed: 12,
  promptPatchesDeployed: 4,
  avgAccuracyDelta: 0.8, // pp
  avgCsatDelta: 0.6, // pp
}

// ---------- Top-line KPIs ----------

export const productionKPIs: KPI[] = [
  {
    id: 'queries',
    label: 'Total queries (since launch)',
    value: '4.50M',
    numericValue: 4_500_000,
    delta: 8.2,
    trend: 'up',
    status: 'green',
    hint: '510.1K unique contributors',
    sparkline: gen(30, 130000, 165000, 'up'),
    layer: 'engineering',
  },
  {
    id: 'csat',
    label: 'Overall CSAT',
    value: '93.05%',
    numericValue: 93.05,
    unit: '%',
    delta: -0.4,
    trend: 'down',
    status: 'yellow',
    target: '≥ 93%',
    hint: '331K rated, 7.4% coverage',
    sparkline: gen(30, 92.0, 94.5, 'flat'),
    layer: 'quality',
    ruleId: 'rule-csat-academic',
  },
  {
    id: 'csat-academic',
    label: 'Academic CSAT',
    value: '92.71%',
    numericValue: 92.71,
    unit: '%',
    delta: -0.6,
    trend: 'down',
    status: 'yellow',
    target: '≥ 90%',
    hint: 'Where the product gets paid',
    sparkline: gen(30, 91.5, 94.0, 'down'),
    layer: 'quality',
    ruleId: 'rule-csat-academic',
  },
  {
    id: 'judge-csat-gap',
    label: 'Judge–CSAT gap',
    value: '+5.7pp',
    numericValue: 5.7,
    unit: 'pp',
    delta: -0.8,
    trend: 'down',
    status: 'yellow',
    target: '< 4pp',
    hint: 'Master Judge stricter than students. Calibrate.',
    sparkline: gen(30, 4, 8, 'down'),
    layer: 'production-eval',
    ruleId: 'rule-judge-sme-agreement',
  },
  {
    id: 'latency',
    label: 'Latency p95',
    value: '12.34s',
    numericValue: 12.34,
    unit: 's',
    delta: -3.1,
    trend: 'down',
    status: 'red',
    target: '≤ 8.0s',
    hint: '54% over AMJ target. LLM call is the bottleneck.',
    sparkline: gen(30, 11.5, 13.5, 'down'),
    layer: 'engineering',
    ruleId: 'rule-latency-p95',
  },
  {
    id: 'cost',
    label: 'Cost per doubt (LLM+TTS)',
    value: '₹2.02',
    numericValue: 2.02,
    unit: '₹',
    delta: -2.4,
    trend: 'down',
    status: 'yellow',
    target: '≤ ₹1.40',
    hint: 'TTS is the remaining lever. LLM-only ₹0.84 already under target.',
    sparkline: gen(30, 1.95, 2.30, 'down'),
    layer: 'engineering',
  },
]

// ---------- Daily trend (30 days) ----------

export const dailyTrend: DailyPoint[] = generateDaily30()

// ---------- Models ----------

export const models: ModelRow[] = [
  {
    model: 'gpt-4.1',
    totalQueries: 1_130_000,
    csat: 94.34,
    downvotePct: 5.66,
    annotatedPct: 27.5,
    micPct: 28.2,
    avgProcessingS: 10.17,
    avgStreamStartS: 3.4,
    costPerDoubt: 2.92,
    status: 'green',
  },
  {
    model: 'gemini-3-flash-preview',
    totalQueries: 280_000,
    csat: 93.75,
    downvotePct: 6.25,
    annotatedPct: 26.1,
    micPct: 24.9,
    avgProcessingS: 9.09,
    avgStreamStartS: 4.16,
    costPerDoubt: 2.16,
    status: 'green',
  },
  {
    model: 'gpt-5.2',
    totalQueries: 2_500,
    csat: 90.38,
    downvotePct: 9.62,
    annotatedPct: 24.0,
    micPct: 18.5,
    avgProcessingS: 17.37,
    avgStreamStartS: 5.81,
    costPerDoubt: 3.08,
    status: 'red',
  },
]

// ---------- Chapters ----------

export const chapterHotspots: ChapterRow[] = [
  { subject: 'Maths', chapter: 'Matrices and Determinants', ratings: 2_780, csat: 89.46, judgePass: 84.2, smePass: 87.0, trend: 'down' },
  { subject: 'Physics', chapter: 'Physical World and Measurement', ratings: 1_892, csat: 92.46, judgePass: 89.1, smePass: 91.5, trend: 'down' },
  { subject: 'Organic Chemistry', chapter: 'Alcohols, Phenols, Ethers', ratings: 3_405, csat: 91.20, judgePass: 88.4, smePass: 90.1, trend: 'flat' },
  { subject: 'Physics', chapter: 'Electrostatics', ratings: 7_648, csat: 94.19, judgePass: 92.1, smePass: 93.8, trend: 'up' },
  { subject: 'Physical Chemistry', chapter: 'Solutions', ratings: 6_729, csat: 93.91, judgePass: 91.3, smePass: 92.6, trend: 'flat' },
  { subject: 'Botany', chapter: 'Plant Kingdom', ratings: 2_140, csat: 92.85, judgePass: 90.5, smePass: 91.8, trend: 'flat' },
  { subject: 'Maths', chapter: 'Differential Equations', ratings: 1_460, csat: 91.05, judgePass: 87.9, smePass: 89.3, trend: 'down' },
  { subject: 'Zoology', chapter: 'Human Physiology', ratings: 3_220, csat: 93.50, judgePass: 91.0, smePass: 92.4, trend: 'up' },
]

// ---------- Anomalies ----------

export const anomalies: Anomaly[] = [
  {
    id: 'a1',
    detectedAt: '2026-04-23',
    severity: 'high',
    metric: 'Late-class missing-image cases',
    description: 'Single-day spike to 953 cases (4.6% of late-class queries). 87% post-class-end suggests stale `is_live` flag on replay.',
    surface: 'Mobile · Live',
    delta: '+278% vs 7-day avg',
    layer: 'engineering',
  },
  {
    id: 'a2',
    detectedAt: '2026-04-20',
    severity: 'med',
    metric: 'Avg CSAT (Langfuse)',
    description: 'Drift from 3.42 → 3.20 over 13 days. Volume doubled in the same window, suggesting heavier traffic mix shift.',
    surface: 'All',
    delta: '−0.20 pts',
    layer: 'quality',
  },
  {
    id: 'a3',
    detectedAt: '2026-04-22',
    severity: 'med',
    metric: 'gpt-5.2 processing time',
    description: '17.37s avg vs gpt-4.1 10.17s. CSAT 90.38% vs 94.34%. Treat as regression hold, not routine experiment.',
    surface: 'Experiments',
    delta: '+71% latency, −4pp CSAT',
    layer: 'models',
  },
  {
    id: 'a4',
    detectedAt: '2026-04-25',
    severity: 'high',
    metric: 'STT-deleted-pre-send rate',
    description: '11.4% on Lakshya JEE Maths, 1.6× the 7-day baseline. Mic confidence proxy.',
    surface: 'Mobile · Live + Mic',
    delta: '+58% vs baseline',
    layer: 'behavioural',
  },
  {
    id: 'a5',
    detectedAt: '2026-04-25',
    severity: 'med',
    metric: 'Master Judge NOT_JUDGABLE rate',
    description: '8.6% / 24h. Drives SME workload up. Most NOT_JUDGABLE are slide-grounded queries with no slide.',
    surface: 'Master Judge v7',
    delta: '+1.8pp',
    layer: 'production-eval',
  },
]

// ---------- Image bucket (the Evals tab Q0 result, three-bucket) ----------

export const imageBuckets = {
  withImage: { queries: 4_411_832, csat: 93.05, ratedQueries: 327_098, askers: 505_491, hint: 'Slide-grounded queries that got the slide. The healthy default.' },
  imageMissingNeeded: { queries: 5_400, csat: 78.30, ratedQueries: 380, askers: 2_100, hint: 'The real defect bucket. Slide-grounded queries that got no slide.' },
  imageMissingNotNeeded: { queries: 49_166, csat: 93.78, ratedQueries: 3_491, askers: 21_304, hint: 'Chitchat, PW platform Qs, generic concepts. No image needed.' },
}

// ---------- Recent traces ----------

export const recentTraces: Trace[] = [
  {
    id: 'trc_a1b2c3',
    timestamp: '2026-04-25T11:34:22Z',
    user: 'Aryan Verma',
    batch: 'Lakshya JEE 2027',
    chapter: 'Matrices and Determinants',
    question: 'Sir cofactor matrix kya hota hai?',
    answer: 'Cofactor matrix mein har element ka cofactor compute karte hain...',
    csat: 'up',
    judgeAcademic: 1,
    judgeExperience: 1,
    judgeOverall: 'PASS',
    smeVerdict: 'PASS',
    latencyProcessingS: 9.2,
    costRupees: 0.84,
    hasImage: true,
    imageNeeded: true,
    mode: 'text',
    isLive: false,
    model: 'gpt-4.1',
  },
  {
    id: 'trc_d4e5f6',
    timestamp: '2026-04-25T11:32:08Z',
    user: 'Sneha Patil',
    batch: 'Udaan 2027 (Class 10th)',
    chapter: 'Light - Reflection and Refraction',
    question: 'why is the focal length of a concave mirror taken negative',
    answer: 'Sign convention ke according, principal axis pe...',
    csat: 'down',
    judgeAcademic: 0,
    judgeExperience: 1,
    judgeOverall: 'FAIL',
    smeVerdict: 'FAIL',
    smeFailureCode: 'A1',
    latencyProcessingS: 14.6,
    costRupees: 0.91,
    hasImage: true,
    imageNeeded: true,
    mode: 'mic',
    isLive: true,
    afterClassEnd: false,
    model: 'gpt-4.1',
  },
  {
    id: 'trc_g7h8i9',
    timestamp: '2026-04-25T11:30:51Z',
    user: 'Rohan Kumar',
    batch: 'Arjuna NEET 2027',
    chapter: 'Plant Kingdom',
    question: 'hello sir hello sir',
    answer: 'Hi Rohan! Aaj kis topic mein help chahiye?',
    csat: 'up',
    judgeAcademic: 1,
    judgeExperience: 1,
    judgeOverall: 'PASS',
    latencyProcessingS: 4.1,
    costRupees: 0.34,
    hasImage: false,
    imageNeeded: false,
    mode: 'mic',
    isLive: true,
    afterClassEnd: true,
    model: 'gemini-3-flash-preview',
  },
  {
    id: 'trc_j1k2l3',
    timestamp: '2026-04-25T11:29:14Z',
    user: 'Priya Sharma',
    batch: 'Junoon 2027 (Class 7th)',
    chapter: 'Animal Kingdom',
    question: 'class kab start hogi sir',
    answer: "I don't have that information. Please contact your batch manager...",
    csat: 'down',
    judgeAcademic: 1,
    judgeExperience: 0,
    judgeOverall: 'NEUTRAL',
    latencyProcessingS: 6.8,
    costRupees: 0.42,
    hasImage: false,
    imageNeeded: false,
    mode: 'mic',
    isLive: true,
    afterClassEnd: false,
    model: 'gpt-4.1',
  },
  {
    id: 'trc_m4n5o6',
    timestamp: '2026-04-25T11:27:43Z',
    user: 'Vivek Singh',
    batch: 'Lakshya NEET 2027',
    chapter: 'Human Physiology',
    question: 'What is the role of mitochondria in respiration?',
    answer: 'Mitochondria are the powerhouses of the cell where ATP is produced via oxidative phosphorylation...',
    csat: 'up',
    judgeAcademic: 1,
    judgeExperience: 1,
    judgeOverall: 'PASS',
    smeVerdict: 'PASS',
    latencyProcessingS: 11.3,
    costRupees: 1.02,
    hasImage: true,
    imageNeeded: true,
    mode: 'text',
    isLive: false,
    model: 'gpt-4.1',
  },
]

// ---------- Layer status (Pulse) ----------

export type LayerStatus = {
  layer: Layer
  label: string
  status: StatusColor
  oneLiner: string
  openAlerts: number
}

export const layerStatuses: LayerStatus[] = [
  {
    layer: 'engineering',
    label: 'Engineering',
    status: 'red',
    oneLiner: 'Latency p95 12.34s — 54% over AMJ target. Image-URL capture clean.',
    openAlerts: 1,
  },
  {
    layer: 'behavioural',
    label: 'Behavioural',
    status: 'yellow',
    oneLiner: 'STT-deleted spike on Lakshya Maths. Follow-up-30s drifting up.',
    openAlerts: 1,
  },
  {
    layer: 'quality',
    label: 'Quality',
    status: 'yellow',
    oneLiner: 'Academic CSAT 92.7% holds. L1 (verbosity) up 1.22× baseline. Offline–prod gap 18pp on gemini-3 Maths.',
    openAlerts: 2,
  },
  {
    layer: 'production-eval',
    label: 'Production Eval',
    status: 'red',
    oneLiner: 'SME queue oldest 28h (breaching 24h SLA). NOT_JUDGABLE 8.6% / 24h.',
    openAlerts: 1,
  },
]

// ---------- helpers ----------

function gen(n: number, min: number, max: number, drift: 'up' | 'down' | 'flat'): number[] {
  const out: number[] = []
  let val = (min + max) / 2
  for (let i = 0; i < n; i++) {
    const noise = (Math.random() - 0.5) * (max - min) * 0.3
    const driftAmt = drift === 'up' ? (max - min) * 0.01 : drift === 'down' ? -(max - min) * 0.01 : 0
    val = Math.max(min, Math.min(max, val + driftAmt + noise))
    out.push(Number(val.toFixed(3)))
  }
  return out
}

function generateDaily30(): DailyPoint[] {
  const days: DailyPoint[] = []
  const today = new Date('2026-04-25')
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    const iso = d.toISOString().slice(0, 10)
    const base = 93 + (Math.random() - 0.5) * 2
    const csat = Number(base.toFixed(2))
    const composite = Number((csat - 1.5 - Math.random() * 1.2).toFixed(2))
    days.push({
      date: iso,
      csat,
      csatRated: Math.round(8000 + Math.random() * 8000),
      latencyP95: Number((11.5 + Math.random() * 2).toFixed(2)),
      costPerDoubt: Number((1.95 + Math.random() * 0.35).toFixed(3)),
      totalQueries: Math.round(125_000 + Math.random() * 40_000),
      defectRate: Number((0.10 + Math.random() * 0.10).toFixed(3)),
      judgeAcademicPass: i < 14 ? Number((87 + Math.random() * 4).toFixed(2)) : undefined,
      judgeExperiencePass: i < 14 ? Number((84 + Math.random() * 5).toFixed(2)) : undefined,
      compositeSatisfaction: composite,
    })
  }
  return days
}
