import { assertRefreshSecret, getAdminClient, json, readRequestBody, refreshRun } from '../_shared.js'

const requiredHeaders = ['research_id', 'interview_date', 'quote']

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' })
  const auth = assertRefreshSecret(req)
  if (!auth.ok) return json(res, auth.status, { error: auth.message })

  const supabase = getAdminClient()
  await refreshRun(supabase, 'student_voice', 'started', 'Student voice upload started.')

  try {
    const csv = await readRequestBody(req)
    const rows = parseCsv(csv)
    const headers = Object.keys(rows[0] ?? {})
    for (const header of requiredHeaders) {
      if (!headers.includes(header)) throw new Error(`Missing required CSV column: ${header}`)
    }

    const payload = rows.map((row) => ({
      id: row.research_id,
      theme: row.theme_tags || row.pm_action_tag || 'Uploaded research theme',
      sentiment: normalizeSentiment(row.trust_sentiment || row.answer_quality_sentiment || row.reliability_sentiment),
      cohort: row.cohort || row.class || row.exam || 'Uploaded CSV',
      quote: row.quote,
      linked_metric: row.linked_metric || 'Unmapped',
      owner: row.owner || '@pm',
      status: normalizeStatus(row.status),
      payload: row,
    }))

    const { error } = await supabase.from('student_voice_themes').upsert(payload, { onConflict: 'id' })
    if (error) throw error

    await refreshRun(supabase, 'student_voice', 'success', `Uploaded ${payload.length} student voice themes.`, { rows: payload.length })
    return json(res, 200, { ok: true, rows: payload.length })
  } catch (error) {
    await refreshRun(supabase, 'student_voice', 'error', error.message ?? String(error))
    return json(res, 500, { error: error.message ?? String(error) })
  }
}

function normalizeSentiment(value) {
  const v = String(value || '').toLowerCase()
  if (['positive', 'neutral', 'negative', 'mixed'].includes(v)) return v
  return 'mixed'
}

function normalizeStatus(value) {
  const v = String(value || '').toLowerCase()
  if (['new', 'triaged', 'in_progress', 'shipped', 'closed'].includes(v)) return v
  return 'new'
}

function parseCsv(csv) {
  const lines = csv.trim().split(/\r?\n/)
  if (lines.length < 2) return []
  const headers = splitCsvLine(lines[0]).map((h) => h.trim())
  return lines.slice(1).map((line) => {
    const values = splitCsvLine(line)
    return Object.fromEntries(headers.map((header, index) => [header, values[index] ?? '']))
  })
}

function splitCsvLine(line) {
  const out = []
  let cur = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"' && line[i + 1] === '"') {
      cur += '"'
      i++
    } else if (ch === '"') {
      quoted = !quoted
    } else if (ch === ',' && !quoted) {
      out.push(cur)
      cur = ''
    } else {
      cur += ch
    }
  }
  out.push(cur)
  return out
}
