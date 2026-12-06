// The React Flow 13 reference page: it builds, it has the scenarios of the Spline page, and its
// scenarios do their work. The drag must move the node, or the bench measures nothing.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { after, before, describe, it } from 'node:test'
import { SCENARIOS } from './fixtures/graph.mjs'
import { serve } from './serve.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))

describe('the React Flow reference page', () => {
  let server
  let browser

  before(async () => {
    const build = spawnSync('pnpm', ['--filter', 'bench-react-flow', 'build'], {
      cwd: join(HERE, '..'),
      encoding: 'utf8',
    })
    assert.equal(build.status, 0, build.stdout + build.stderr)
    server = await serve(join(HERE, 'react-flow', 'dist'))
    const { chromium } = await import('playwright')
    browser = await chromium.launch()
  })

  after(async () => {
    await browser?.close()
    await server?.close()
  })

  const open = async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(server.url)
    await page.waitForFunction(() => window.__splineBench)
    return { page, errors }
  }

  it('has the scenarios of the fixtures, and mounts the nodes of mount-1k', async () => {
    const { page, errors } = await open()
    assert.deepEqual(
      await page.evaluate(() => window.__splineBench.scenarios),
      Object.keys(SCENARIOS),
    )
    await page.evaluate(() => window.__splineBench.run('mount-1k'))
    const shown = await page.locator('.react-flow__node').count()
    assert.ok(shown > 20 && shown < 1_000, `${shown} nodes on the page: the culling works`)
    assert.deepEqual(errors, [])
    await page.close()
  })

  it('mounts each node of fit-1k: they are all in the view', async () => {
    const { page, errors } = await open()
    await page.evaluate(() => window.__splineBench.run('fit-1k'))
    assert.equal(await page.locator('.react-flow__node').count(), 1_000)
    assert.deepEqual(errors, [])
    await page.close()
  })

  it('moves the first node in drag-5k', async () => {
    const { page, errors } = await open()
    await page.evaluate(() => window.__splineBench.prepare('drag-5k'))
    const node = page.locator('.react-flow__node[data-id="n0"]')
    const before = await node.evaluate(element => element.style.transform)
    await page.evaluate(() => window.__splineBench.run('drag-5k'))
    assert.notEqual(await node.evaluate(element => element.style.transform), before)
    assert.deepEqual(errors, [])
    await page.close()
  })
})
