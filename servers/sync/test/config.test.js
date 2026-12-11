// The config of the sync server: till.yml, through src/till.gen.ts, with the env var names of
// fly.toml. No network.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { load } from '@till-ts/node'
import { manifest } from '../src/till.gen.ts'

test('reads the env vars, with the defaults of PORT and SPLINE_MAX_DOCS', async () => {
  const env = await load(manifest, {
    mode: 'env',
    source: { SPLINE_ALLOWED_ORIGINS: 'https://joegaudet.com' },
  })
  assert.equal(env.SPLINE_ALLOWED_ORIGINS, 'https://joegaudet.com')
  assert.equal(env.PORT, 8080)
  assert.equal(env.SPLINE_MAX_DOCS, 500)
})

test('refuses to start with no SPLINE_ALLOWED_ORIGINS', async () => {
  await assert.rejects(load(manifest, { mode: 'env', source: {} }), /SPLINE_ALLOWED_ORIGINS/)
})
