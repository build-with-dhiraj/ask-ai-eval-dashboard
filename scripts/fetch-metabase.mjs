#!/usr/bin/env node
/**
 * Refresh Metabase-backed dashboard snapshots through the authenticated
 * Metabase Raven fork. This intentionally uses Metabase's deterministic
 * /api/dataset endpoint instead of asking Raven chat to regenerate SQL.
 *
 * Required env:
 *   METABASE_SESSION_COOKIE   Cookie header value from an authenticated session.
 *
 * Optional env:
 *   METABASE_BASE_URL         Defaults to https://metabase-raven-data.penpencil.co
 *   METABASE_DATABASE_ID      Defaults to 894 (Trino-Prod)
 *
 * Examples:
 *   METABASE_SESSION_COOKIE='metabase.SESSION=...' npm run mb:fetch
 *   npm run mb:fetch -- --only 02_chapter_csat
 *   npm run mb:fetch -- --include-blocked
 */

import { readFile, readdir, writeFile } from 'node:fs/promises'
import { dirname, join, basename } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const SNAPSHOT_DIR = join(__dirname, '..', 'src', 'data', 'snapshots', 'metabase')
const QUERY_DIR = join(SNAPSHOT_DIR, 'queries')

const BASE_URL = process.env.METABASE_BASE_URL ?? 'https://metabase-raven-data.penpencil.co'
const DATABASE_ID = Number(process.env.METABASE_DATABASE_ID ?? 894)
const COOKIE = process.env.METABASE_SESSION_COOKIE ?? process.env.METABASE_COOKIE
const args = process.argv.slice(2)
const includeBlocked = args.includes('--include-blocked')
const listOnly = args.includes('--list')
const smokeOnly = args.includes('--smoke')
const onlyIdx = args.indexOf('--only')
const only = onlyIdx >= 0 ? args[onlyIdx + 1] : null

const files = (await readdir(QUERY_DIR))
  .filter((name) => name.endsWith('.sql'))
  .sort()
  .filter((name) => (only ? name.includes(only) : true))

if (files.length === 0) {
  console.error(`No query files matched ${only ? `"${only}"` : 'the query directory'}.`)
  process.exit(1)
}

if (listOnly) {
  for (const file of files) {
    const sql = await readFile(join(QUERY_DIR, file), 'utf8')
    console.log(`${file}${isBlockedQuery(sql) ? '  (blocked prerequisite)' : ''}`)
  }
  process.exit(0)
}

if (!COOKIE) {
  console.error(
    [
      'ERROR: METABASE_SESSION_COOKIE is required.',
      '',
      'Use an authenticated Metabase Raven session cookie, scoped to:',
      `  ${BASE_URL}`,
      '',
      'Example:',
      "  METABASE_SESSION_COOKIE='metabase.SESSION=...' npm run mb:fetch",
    ].join('\n'),
  )
  process.exit(1)
}

console.log(`Metabase source: ${BASE_URL}`)
console.log(`Database id:     ${DATABASE_ID}`)
console.log(`Queries:         ${files.length}`)
console.log()

if (smokeOnly) {
  const data = await runDatasetQuery('select 1 as ok')
  console.log(`smoke ok: ${JSON.stringify(data)}`)
  process.exit(0)
}

for (const file of files) {
  const queryPath = join(QUERY_DIR, file)
  const sql = await readFile(queryPath, 'utf8')
  const outputName = file.replace(/\.sql$/, '.json')
  const outputPath = join(SNAPSHOT_DIR, outputName)

  if (!includeBlocked && isBlockedQuery(sql)) {
    console.log(`→ ${file} ... skipped (blocked by documented prerequisite)`)
    continue
  }

  process.stdout.write(`→ ${file} ...`)
  try {
    const data = await runDatasetQuery(stripSqlComments(sql))
    const snapshot = {
      fetchedAt: new Date().toISOString(),
      source: 'metabase-raven',
      databaseId: DATABASE_ID,
      queryFile: `queries/${file}`,
      rowCount: data.length,
      note: `Fetched via ${BASE_URL}/api/dataset`,
      data,
    }

    await writeFile(outputPath, JSON.stringify(snapshot, null, 2) + '\n', 'utf8')
    console.log(` ${data.length} rows → ${basename(outputPath)}`)
  } catch (error) {
    console.log(' FAILED')
    console.error(`   ${error.message ?? error}`)
  }
}

async function runDatasetQuery(query) {
  const response = await fetch(`${BASE_URL}/api/dataset`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json',
      cookie: COOKIE,
    },
    body: JSON.stringify({
      database: DATABASE_ID,
      type: 'native',
      native: { query },
      parameters: [],
    }),
  })

  const text = await response.text()
  let payload
  try {
    payload = JSON.parse(text)
  } catch {
    throw new Error(`Non-JSON response (${response.status}): ${text.slice(0, 300)}`)
  }

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${JSON.stringify(payload).slice(0, 500)}`)
  }

  return normalizeMetabaseRows(payload)
}

function isBlockedQuery(sql) {
  return /^-- .*BLOCKED\b/mi.test(sql)
}

function stripSqlComments(sql) {
  return sql
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')
    .trim()
}

function normalizeMetabaseRows(payload) {
  const result = payload?.data
  const rows = result?.rows
  const cols = result?.cols

  if (!Array.isArray(rows) || !Array.isArray(cols)) return []

  const names = cols.map((col, index) => col.name ?? col.display_name ?? `col_${index}`)
  return rows.map((row) => {
    const obj = {}
    names.forEach((name, index) => {
      obj[name] = row[index] ?? null
    })
    return obj
  })
}
