import { assertRefreshSecret, getAdminClient, json, refreshRun } from '../_shared.js'
import { deriveLangfuseMetricCards, fetchLangfuseObservabilitySnapshots } from './_langfuse-live.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' })
  const auth = assertRefreshSecret(req)
  if (!auth.ok) return json(res, auth.status, { error: auth.message })

  const supabase = getAdminClient()
  await refreshRun(supabase, 'langfuse', 'started', 'Langfuse refresh started.')

  try {
    const { fetchedAt, snapshots } = await fetchLangfuseObservabilitySnapshots()
    const rows = Object.entries(snapshots).map(([snapshotKey, payload]) => ({
      source: 'langfuse',
      snapshot_key: snapshotKey,
      payload,
      fetched_at: payload?.fetchedAt ?? fetchedAt,
    }))

    const { error } = await supabase.from('dashboard_snapshots').upsert(rows, { onConflict: 'source,snapshot_key' })
    if (error) throw error

    const metricCards = deriveLangfuseMetricCards(snapshots)
    const { error: metricError } = await supabase.from('metric_cards').upsert(metricCards, { onConflict: 'id' })
    if (metricError) throw metricError

    await refreshRun(supabase, 'langfuse', 'success', `Fetched ${rows.length} live Langfuse observability snapshots.`, {
      rows: rows.length,
      metricCards: metricCards.length,
      fetchedAt,
      mode: 'observability',
    })
    return json(res, 200, { ok: true, rows: rows.length, metricCards: metricCards.length, fetchedAt, mode: 'observability' })
  } catch (error) {
    await refreshRun(supabase, 'langfuse', 'error', error.message ?? String(error))
    return json(res, 500, { error: error.message ?? String(error) })
  }
}
