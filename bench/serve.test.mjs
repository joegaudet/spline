// Tests for the static server of the bench pages.
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'

import { serve } from './serve.mjs'

const dir = mkdtempSync(join(tmpdir(), 'spline-serve-'))
writeFileSync(join(dir, 'index.html'), '<p>the app</p>')
writeFileSync(join(dir, 'app.js'), 'export {}')
after(() => rmSync(dir, { recursive: true, force: true }))

describe('serve', () => {
  it('serves a file with its type', async () => {
    const server = await serve(dir)
    try {
      const response = await fetch(new URL('app.js', server.url))
      assert.equal(response.status, 200)
      assert.equal(response.headers.get('content-type'), 'text/javascript')
    } finally {
      await server.close()
    }
  })

  it('serves index.html for a route of the app: a path with no file and no extension', async () => {
    const server = await serve(dir)
    try {
      const response = await fetch(new URL('bench', server.url))
      assert.equal(response.status, 200)
      assert.equal(await response.text(), '<p>the app</p>')
      assert.equal((await fetch(new URL('missing.js', server.url))).status, 404)
    } finally {
      await server.close()
    }
  })
})
