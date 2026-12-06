// The port map of @spline-ts/core names each file in the package: a ported file has a row in
// the table, and a Spline file is in the list of Spline files. Each ported file starts with the
// MIT header that names its upstream file.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { test } from 'node:test'
import { parsePins, parsePortMap, ROOT } from './upstream-diff.mjs'

const CORE = join(ROOT, 'packages/core')
const map = readFileSync(join(CORE, 'PORT_MAP.md'), 'utf8')
const rows = parsePortMap(map)

const files = dir =>
  readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
    entry.isDirectory() ? files(join(dir, entry.name)) : [join(dir, entry.name)],
  )
const sources = ['src', 'tests']
  .flatMap(dir => files(join(CORE, dir)))
  .map(file => `packages/core/${relative(CORE, file)}`)
  .filter(file => file.endsWith('.ts'))

test('each file of the core package is a ported file or a Spline file', () => {
  const ported = new Set(rows.map(row => row.spline))
  const spline = map.slice(map.indexOf('## Spline files'), map.indexOf('## Ported files'))
  const missing = sources.filter(
    file => !ported.has(file) && !spline.includes(`\`${file.replace('packages/core/', '')}\``),
  )
  assert.deepEqual(missing, [])
  assert.deepEqual(
    [...ported].filter(file => !sources.includes(file)),
    [],
    'each row names a file that exists',
  )
})

test('each ported file has the MIT header with its upstream path and version', () => {
  const pins = parsePins(readFileSync(join(ROOT, 'PORT_MAP.md'), 'utf8'))
  for (const row of rows) {
    assert.equal(row.version, pins['@spline-ts/core'])
    const first = readFileSync(join(ROOT, row.spline), 'utf8').split('\n')[0]
    assert.equal(
      first,
      `// Ported from @xyflow/system (MIT, Copyright (c) 2019-2025 webkid GmbH), ${row.upstream} @ ${row.version}.`,
    )
  }
})
