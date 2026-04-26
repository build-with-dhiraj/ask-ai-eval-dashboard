import { assertRefreshSecret, getAdminClient, json, readRequestBody, refreshRun } from '../_shared.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' })
  const auth = assertRefreshSecret(req)
  if (!auth.ok) return json(res, auth.status, { error: auth.message })

  const supabase = getAdminClient()
  await refreshRun(supabase, 'sme_audit', 'started', 'SME audit upload started.')

  try {
    const raw = await readRequestBody(req)
    const body = raw ? JSON.parse(raw) : {}
    const rows = Array.isArray(body.rows) ? body.rows : []
    if (rows.length === 0) throw new Error('Expected JSON body with rows array.')

    const payload = rows.map((row) => ({
      chapter: row.chapter,
      subject: row.subject ?? null,
      samples_pending: Number(row.samples_pending ?? row.samplesPending ?? 0),
      sme_assigned: row.sme_assigned ?? row.smeAssigned ?? null,
      oldest_pending_hours: Number(row.oldest_pending_hours ?? row.oldestPendingHours ?? 0),
      tat_target_hours: Number(row.tat_target_hours ?? row.tatTargetHours ?? 24),
      status: row.status ?? 'green',
    }))

    const { error } = await supabase.from('sme_queue_snapshots').insert(payload)
    if (error) throw error

    await refreshRun(supabase, 'sme_audit', 'success', `Uploaded ${payload.length} SME queue rows.`, { rows: payload.length })
    return json(res, 200, { ok: true, rows: payload.length })
  } catch (error) {
    await refreshRun(supabase, 'sme_audit', 'error', error.message ?? String(error))
    return json(res, 500, { error: error.message ?? String(error) })
  }
}
