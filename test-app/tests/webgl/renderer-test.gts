// WI-7 of the plan: the renderer of @spline-ts/webgl draws a box, a line and a point at their
// place in the viewport of the DOM layer (screen = flow * zoom + (x, y)). Headless Chrome with
// no GPU has no WebGL2: there the same tests run on the 2D canvas fallback, and a test checks
// that createRenderer gives null so the caller can fall back.
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { modifier } from 'ember-modifier'
import { ember } from '@harnessed-ts/ember'
import {
  createCanvas2DRenderer,
  createRenderer,
  isWebGL2Supported,
  type Renderer,
} from '@spline-ts/webgl'
import { CanvasHarness } from '@spline-ts/test-support'
import Surface from '../charts/surface.gts'
import { auditLightAndDark } from '../charts/audit.ts'

const WIDTH = 200
const HEIGHT = 100

/** The WebGL2 renderer, or the 2D canvas renderer when WebGL2 is missing. */
function rendererFor(canvas: HTMLCanvasElement): Renderer {
  const renderer =
    createRenderer(canvas, { preserveDrawingBuffer: true }) ?? createCanvas2DRenderer(canvas)
  if (!renderer) throw new Error('no renderer for the canvas')
  canvas.dataset['renderer'] = renderer.kind
  renderer.resize(WIDTH, HEIGHT, 1)
  return renderer
}

/** A box of 40 x 30 at (50, 20), in red, at the viewport (10, 5) and zoom 1.5. */
const drawBox = modifier((canvas: HTMLCanvasElement) => {
  const renderer = rendererFor(canvas)
  renderer.setBoxes(new Float32Array([50, 20, 40, 30]), { colors: [1, 0, 0, 1] })
  renderer.setViewport({ x: 10, y: 5, zoom: 1.5 })
  renderer.draw()
  return () => renderer.destroy()
})

/** A horizontal blue line at y = 50, 4 pixels wide, and a green point of 12 pixels at (150, 20). */
const drawLineAndPoint = modifier((canvas: HTMLCanvasElement) => {
  const renderer = rendererFor(canvas)
  renderer.setLines(new Float32Array([0, 50, 200, 50]), { colors: [0, 0, 1, 1], width: 4 })
  renderer.setPoints(new Float32Array([150, 20]), { colors: [0, 1, 0, 1], sizes: 12 })
  renderer.draw()
  return () => renderer.destroy()
})

/** A canvas that has a 2D context: it can have no WebGL2 context, so the fallback draws. */
const drawWithoutWebGL = modifier((canvas: HTMLCanvasElement) => {
  canvas.getContext('2d')
  const renderer = rendererFor(canvas)
  renderer.setBoxes(new Float32Array([50, 20, 40, 30]), { colors: [1, 0, 0, 1] })
  renderer.setViewport({ x: 10, y: 5, zoom: 1.5 })
  renderer.draw()
  return () => renderer.destroy()
})

const RENDERER = isWebGL2Supported() ? 'webgl2' : 'canvas2d'

module('WebGL | renderer', function (hooks) {
  setupRenderingTest(hooks)

  test('draws a box at its screen place: flow * zoom + (x, y)', async function () {
    await render(
      <template>
        <Surface>
          <p>A red box of 40 by 30 at (50, 20).</p>
          <canvas
            style="width: 200px; height: 100px"
            aria-hidden="true"
            data-test-spline-canvas
            {{drawBox}}
          ></canvas>
        </Surface>
      </template>,
    )
    const drawing = new CanvasHarness(ember())
    await drawing.renderer.should.equal(RENDERER)
    // The box is from (85, 35) to (145, 80) on the screen.
    await drawing.pixel({ x: 100, y: 50 }).should.deep.equal([255, 0, 0, 255])
    await drawing.pixel({ x: 140, y: 75 }).should.deep.equal([255, 0, 0, 255])
    await drawing.pixel({ x: 80, y: 50 }).should.deep.equal([0, 0, 0, 0])
    await drawing.pixel({ x: 150, y: 50 }).should.deep.equal([0, 0, 0, 0])
    await drawing.pixel({ x: 100, y: 85 }).should.deep.equal([0, 0, 0, 0])
    await auditLightAndDark()
  })

  test('draws a line with a width in pixels, and a round point', async function () {
    await render(
      <template>
        <Surface>
          <p>A blue line and a green point.</p>
          <canvas
            style="width: 200px; height: 100px"
            aria-hidden="true"
            data-test-spline-canvas
            {{drawLineAndPoint}}
          ></canvas>
        </Surface>
      </template>,
    )
    const drawing = new CanvasHarness(ember())
    await drawing.pixel({ x: 20, y: 50 }).should.deep.equal([0, 0, 255, 255])
    await drawing.pixel({ x: 20, y: 40 }).should.deep.equal([0, 0, 0, 0])
    await drawing.pixel({ x: 150, y: 20 }).should.deep.equal([0, 255, 0, 255])
    // The corner of the square of the point is out of the circle.
    await drawing.pixel({ x: 155, y: 25 }).should.deep.equal([0, 0, 0, 0])
    await auditLightAndDark()
  })

  test('createRenderer gives null with no WebGL2 context, and the 2D fallback draws the same box', async function () {
    await render(
      <template>
        <Surface>
          <p>A red box on the 2D canvas.</p>
          <canvas
            style="width: 200px; height: 100px"
            aria-hidden="true"
            data-test-spline-canvas
            {{drawWithoutWebGL}}
          ></canvas>
        </Surface>
      </template>,
    )
    const drawing = new CanvasHarness(ember())
    await drawing.renderer.should.equal('canvas2d')
    await drawing.pixel({ x: 100, y: 50 }).should.deep.equal([255, 0, 0, 255])
    await drawing.pixel({ x: 80, y: 50 }).should.deep.equal([0, 0, 0, 0])
    await auditLightAndDark()
  })
})
