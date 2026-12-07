// The config of the model proxy: till.yml, through src/till.gen.js, with the env var names that
// Vercel sets. No network. It is in test/till/ because the root `pnpm test` runs
// test/*.test.js with no install of this folder, and this test needs @till-ts/node.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { load } from '@till-ts/node'
import { manifest } from '../../src/till.gen.js'

test('reads the env vars, with the defaults of the model and the rate limit', async () => {
  const env = await load(manifest, { mode: 'env', source: { ANTHROPIC_API_KEY: 'key' } })
  assert.equal(env.ANTHROPIC_API_KEY, 'key')
  assert.equal(env.SPLINE_MODEL, 'claude-sonnet-5-5')
  assert.equal(env.SPLINE_RATE_LIMIT, 10)
  assert.equal(env.SPLINE_ALLOWED_ORIGINS, undefined)
})

test('refuses a rate limit that is not a whole number', async () => {
  await assert.rejects(
    load(manifest, { mode: 'env', source: { SPLINE_RATE_LIMIT: 'ten' } }),
    /SPLINE_RATE_LIMIT/,
  )
})
