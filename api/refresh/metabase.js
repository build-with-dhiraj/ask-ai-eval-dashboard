import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { assertRefreshSecret, getAdminClient, json, refreshRun } from '../_shared.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' })
  const auth = assertRefreshSecret(req)
  if (!auth.ok) return json(res, auth.status, { error: auth.message })

  const supabase = getAdminClient()
  await refreshRun(supabase, 'metabase', 'started', 'Metabase refresh started.')

  try {
    // Phase 1: store current whitelisted Metabase/Raven JSON snapshots.
    // Phase 2 can run the SQL files against Metabase /api/dataset server-side.
    const dir = join(process.cwd(), 'src', 'data', 'snapshots', 'metabase')
    const files = (await readdir(dir)).filter((file) => file.endsWith('.json')).sort()
    const rows = []
    for (const file of files) {
      const payload = JSON.parse(await readFile(join(dir, file), 'utf8'))
      rows.push({
        source: 'metabase',
        snapshot_key: file.replace(/\.json$/, ''),
        payload,
        fetched_at: payload.fetchedAt ?? null,
      })
    }

    const { error } = await supabase.from('dashboard_snapshots').upsert(rows, { onConflict: 'source,snapshot_key' })
    if (error) throw error

    await refreshRun(supabase, 'metabase', 'success', `Stored ${rows.length} Metabase snapshots.`, { rows: rows.length })
    return json(res, 200, { ok: true, rows: rows.length })
  } catch (error) {
    await refreshRun(supabase, 'metabase', 'error', error.message ?? String(error))
    return json(res, 500, { error: error.message ?? String(error) })
  }
}
