import { assertRefreshSecret, getAdminClient, json, refreshRun, readRequestBody } from '../_shared.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' })
  const auth = assertRefreshSecret(req)
  if (!auth.ok) return json(res, auth.status, { error: auth.message })

  const supabase = getAdminClient()
  await refreshRun(supabase, 'experiments', 'started', 'Experiment refresh started.')

  try {
    const raw = await readRequestBody(req)
    const body = raw ? JSON.parse(raw) : {}
    const experiments = Array.isArray(body.experiments) ? body.experiments : []
    const readouts = Array.isArray(body.readouts) ? body.readouts : []

    if (experiments.length > 0) {
      const { error } = await supabase.from('experiments').upsert(experiments, { onConflict: 'id' })
      if (error) throw error
    }
    if (readouts.length > 0) {
      const { error } = await supabase.from('experiment_readouts').insert(readouts)
      if (error) throw error
    }

    await refreshRun(supabase, 'experiments', 'success', `Upserted ${experiments.length} experiments and ${readouts.length} readouts.`, {
      experiments: experiments.length,
      readouts: readouts.length,
    })
    return json(res, 200, { ok: true, experiments: experiments.length, readouts: readouts.length })
  } catch (error) {
    await refreshRun(supabase, 'experiments', 'error', error.message ?? String(error))
    return json(res, 500, { error: error.message ?? String(error) })
  }
}
