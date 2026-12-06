#!/usr/bin/env node
// The touch check of the demos (decision 8, NFR-8, ADR-0001). It serves the built demo page
// (docs/site/demo, from `pnpm demo:build`) and runs each gesture of each flow demo twice: at
// 390 px with a touch screen, and at 1280 px with a mouse. A touch gesture goes through the
// Chrome DevTools Protocol (Input.dispatchTouchEvent), as a finger does.
//
//   pnpm demo:touch          after `pnpm demo:build`; `pnpm site:gate` runs it
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const root = resolve(fileURLToPath(new URL('../../docs/site', import.meta.url)))
const BASE = '/spline/'
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' }

/** The flow demos and the gestures that each one has. */
export const CHECKS = {
  workflow: ['pan', 'pinch', 'drag', 'connect', 'box'],
}

function serve() {
  const server = createServer((request, response) => {
    let path = decodeURIComponent(new URL(request.url, 'http://x').pathname)
    if (!path.startsWith(BASE)) path = BASE
    let file = join(root, path.slice(BASE.length))
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
    if (!existsSync(file)) {
      response.writeHead(404)
      response.end()
      return
    }
    response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
    response.end(readFileSync(file))
  })
  return new Promise(done => server.listen(0, '127.0.0.1', () => done(server)))
}

const viewportOf = page =>
  page.evaluate(() => {
    const style = document.querySelector('[data-test-spline-viewport]')?.getAttribute('style') ?? ''
    const t = /translate\(\s*(-?[\d.e+-]+)px\s*,\s*(-?[\d.e+-]+)px\s*\)\s*scale\(\s*([\d.e+-]+)\s*\)/.exec(style)
    return t ? { x: Number(t[1]), y: Number(t[2]), zoom: Number(t[3]) } : null
  })

/** An empty point of the pane: no node, no handle, no panel under it. */
const emptyPoint = page =>
  page.evaluate(() => {
    const pane = document.querySelector('[data-test-spline-pane]').getBoundingClientRect()
    for (let fy = 0.35; fy < 0.95; fy += 0.05) {
      for (let fx = 0.3; fx < 0.95; fx += 0.05) {
        const x = pane.left + pane.width * fx
        const y = pane.top + pane.height * fy
        const element = document.elementFromPoint(x, y)
        if (element?.matches('[data-test-spline-pane], .spline-viewport, .spline-edges, .spline-nodes, .spline-background, .spline-background *'))
          return { x, y }
      }
    }
    return null
  })

const center = async locator => {
  const box = await locator.boundingBox()
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

/** A gesture of fingers: a list of frames, each a list of points (one for each finger). */
async function touch(cdp, frames, holdMs = 0) {
  const points = frame => frame.map((p, id) => ({ x: p.x, y: p.y, id, radiusX: 8, radiusY: 8, force: 1 }))
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(frames[0]) })
  if (holdMs) await new Promise(r => setTimeout(r, holdMs))
  for (const frame of frames.slice(1)) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(frame) })
    await new Promise(r => setTimeout(r, 16))
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await new Promise(r => setTimeout(r, 150))
}

const line = (a, b, steps = 8) =>
  Array.from({ length: steps + 1 }, (_, i) => [{ x: a.x + ((b.x - a.x) * i) / steps, y: a.y + ((b.y - a.y) * i) / steps }])

async function mouseDrag(page, a, b, { shift = false } = {}) {
  if (shift) await page.keyboard.down('Shift')
  await page.mouse.move(a.x, a.y)
  await page.mouse.down()
  await page.mouse.move(b.x, b.y, { steps: 10 })
  await page.mouse.up()
  if (shift) await page.keyboard.up('Shift')
  await page.waitForTimeout(150)
}

async function checkDemo(browser, url, id, gestures, mode) {
  const phone = mode === 'touch'
  const context = await browser.newContext(
    phone
      ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }
      : { viewport: { width: 1280, height: 800 } },
  )
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(`${url}demo/#/demo/${id}`)
  await page.waitForSelector('[data-test-spline-flow][data-state="ready"]', { timeout: 30_000 })
  await page.waitForTimeout(400)
  const cdp = phone ? await context.newCDPSession(page) : null
  const failures = []
  const expect = (ok, what) => {
    if (!ok) failures.push(`${id} ${mode}: ${what}`)
  }

  if (gestures.includes('pan')) {
    const before = await viewportOf(page)
    const a = await emptyPoint(page)
    const b = { x: a.x - 60, y: a.y - 40 }
    if (phone) await touch(cdp, line(a, b))
    else await mouseDrag(page, a, b)
    const after = await viewportOf(page)
    expect(after && before && (after.x !== before.x || after.y !== before.y), 'a drag on the pane does not pan')
  }
  if (gestures.includes('pinch')) {
    const before = await viewportOf(page)
    const c = await emptyPoint(page)
    if (phone) {
      const frames = Array.from({ length: 9 }, (_, i) => [
        { x: c.x - 20 - i * 8, y: c.y },
        { x: c.x + 20 + i * 8, y: c.y },
      ])
      await touch(cdp, frames)
    } else {
      await page.mouse.move(c.x, c.y)
      await page.mouse.wheel(0, -300)
      await page.waitForTimeout(200)
    }
    const after = await viewportOf(page)
    expect(after && before && after.zoom > before.zoom, 'a pinch (or the wheel) does not zoom in')
  }
  if (gestures.includes('drag')) {
    const node = page.locator('[data-test-spline-node]').nth(1)
    const id = await node.getAttribute('data-id')
    const before = await node.getAttribute('style')
    const a = await center(node)
    const b = { x: a.x + 40, y: a.y + 30 }
    if (phone) await touch(cdp, line(a, b))
    else await mouseDrag(page, a, b)
    const after = await page.locator(`[data-test-spline-node][data-id="${id}"]`).getAttribute('style')
    expect(after !== before, 'a drag of a node does not move it')
  }
  if (gestures.includes('connect')) {
    const edges = await page.locator('[data-test-spline-edge]').count()
    const sources = page.locator('[data-test-spline-node] .spline-handle.source.connectable')
    const targets = page.locator('[data-test-spline-node] .spline-handle.target.connectable')
    let connected = false
    // Try pairs until one connection is valid (the demos can refuse a pair).
    for (let s = 0; s < Math.min(await sources.count(), 4) && !connected; s++) {
      for (let t = (await targets.count()) - 1; t >= 0 && !connected; t--) {
        const a = await center(sources.nth(s))
        const b = await center(targets.nth(t))
        if (Math.hypot(a.x - b.x, a.y - b.y) < 30) continue
        if (phone) await touch(cdp, line(a, b, 10))
        else await mouseDrag(page, a, b)
        connected = (await page.locator('[data-test-spline-edge]').count()) > edges
      }
    }
    expect(connected, 'a drag from a handle to a handle does not connect')
  }
  if (gestures.includes('box')) {
    const a = await emptyPoint(page)
    const pane = await page.locator('[data-test-spline-pane]').boundingBox()
    const b = { x: pane.x + 4, y: pane.y + 4 }
    if (phone) await touch(cdp, line(a, b), 650)
    else await mouseDrag(page, a, b, { shift: true })
    const selected = await page.locator('[data-test-spline-node].selected').count()
    expect(selected > 0, `a selection box (${phone ? 'long press' : 'Shift and a drag'}) selects no node`)
  }
  for (const error of errors) failures.push(`${id} ${mode}: page error: ${error}`)
  await context.close()
  return failures
}

async function main() {
  if (!existsSync(join(root, 'demo', 'index.html'))) {
    console.error('demo:touch: no docs/site/demo/index.html; run pnpm demo:build first')
    process.exit(1)
  }
  const server = await serve()
  const url = `http://127.0.0.1:${server.address().port}${BASE}`
  const browser = await chromium.launch()
  const failures = []
  let runs = 0
  try {
    for (const [id, gestures] of Object.entries(CHECKS)) {
      for (const mode of ['touch', 'mouse']) {
        runs++
        const found = await checkDemo(browser, url, id, gestures, mode)
        failures.push(...found)
        console.log(`${found.length ? 'FAIL' : 'pass'}  ${id} (${mode}: ${gestures.join(', ')})`)
      }
    }
  } finally {
    await browser.close()
    server.close()
  }
  for (const failure of failures) console.error(`  ${failure}`)
  console.log(`demo:touch: ${runs - new Set(failures.map(f => f.split(':')[0])).size} of ${runs} runs pass`)
  process.exit(failures.length ? 1 : 0)
}

await main()
