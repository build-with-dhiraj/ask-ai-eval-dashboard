import { createClient } from '@supabase/supabase-js'

export function json(res, status, payload) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json')
  res.end(JSON.stringify(payload))
}

export function assertRefreshSecret(req) {
  const expected = process.env.REFRESH_SECRET
  if (!expected) return { ok: false, status: 500, message: 'REFRESH_SECRET is not configured.' }
  const provided = req.headers['x-refresh-secret'] || new URL(req.url, 'http://local').searchParams.get('secret')
  if (provided !== expected) return { ok: false, status: 401, message: 'Invalid refresh secret.' }
  return { ok: true }
}

export function getAdminClient() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('SUPABASE_URL/VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.')
  return createClient(url, key, { auth: { persistSession: false } })
}

export async function refreshRun(supabase, source, status, message, payload = {}) {
  await supabase.from('refresh_runs').insert({
    source,
    status,
    message,
    payload,
    finished_at: status === 'started' ? null : new Date().toISOString(),
  })
}

export async function readRequestBody(req) {
  const chunks = []
  for await (const chunk of req) chunks.push(Buffer.from(chunk))
  return Buffer.concat(chunks).toString('utf8')
}
