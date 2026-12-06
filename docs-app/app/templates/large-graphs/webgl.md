# WebGL

`@spline-ts/webgl` is a small WebGL2 renderer of instanced quads. It draws the
[level of detail](level-of-detail.md) layer of Flow and the large-data charts. It does not use
deck.gl or sigma.js. It makes one draw call for all the lines, one for all the boxes and one for
all the points.

`@spline-ts/ember` depends on it. Flow loads it on demand, so you do not import it for the LOD
layer.

## Load it on demand

The package has no side effect. Load it with a dynamic import:

```ts
const webgl = await import('@spline-ts/webgl')
```

## The renderer

```ts
import { createRenderer, createCanvas2DRenderer } from '@spline-ts/webgl'

const renderer = createRenderer(canvas) ?? createCanvas2DRenderer(canvas)
renderer.resize(800, 600, window.devicePixelRatio)
renderer.setBoxes(new Float32Array([0, 0, 150, 40, 200, 0, 150, 40]), {
  colors: [0.2, 0.4, 0.8, 1],
})
renderer.setLines(new Float32Array([150, 20, 200, 20]), { curve: true, width: 1 })
renderer.setViewport({ x: 0, y: 0, zoom: 1 })
renderer.draw()
```

- `createRenderer(canvas, options?)` returns `null` when the canvas has no WebGL2 context.
- `createCanvas2DRenderer(canvas, options?)` has the same API on a 2D canvas. It is slower.
- `isWebGL2Supported()` tells if the browser has WebGL2.

| Member                                                | What it does                                                                   |
| ----------------------------------------------------- | ------------------------------------------------------------------------------ |
| `setBoxes(boxes, { colors })`                         | The boxes: `x, y, w, h` for each box, in flow units.                           |
| `setLines(lines, { colors, width, curve, segments })` | The lines: `x1, y1, x2, y2` for each line. `curve: true` draws a bezier curve. |
| `setPoints(points, { sizes, colors })`                | The points: `x, y` for each point. `sizes` is in CSS pixels.                   |
| `setViewport({ x, y, zoom })`                         | The viewport: `screen = flow * zoom + (x, y)`.                                 |
| `resize(width, height, devicePixelRatio)`             | The size of the canvas in CSS pixels.                                          |
| `draw()`                                              | Draws the lines, then the boxes, then the points.                              |
| `destroy()`                                           | Frees the GPU buffers and the programs.                                        |
| `kind`                                                | `webgl2` or `canvas2d`.                                                        |
| `counts`                                              | The number of boxes, line segments and points.                                 |

`colors` is one `RGBA` (`[r, g, b, a]`, each from 0 to 1), or a `Float32Array` with 4 floats for
each item.

## The helpers

- `parseCssColor(text)` reads hex, `rgb()`, `hsl()`, `oklab()`, `oklch()` and the common named
  colors. Use it to read a color from a CSS custom property.
- `projectionMatrix`, `flowToScreen` and `screenToFlow`: the viewport transform.
- `toBoxArray`, `toLineArray`, `polylineSegments` and `tessellateCurves` pack the buffers.
- `PointIndex` finds the nearest point in a uniform grid:

```ts
const index = new PointIndex(points) // x, y, x, y, …
const nearest = index.nearest(x, y, maxDistance) // the point number, or -1
```

## Test it

`CanvasHarness` of `@spline-ts/test-support` reads `renderer()` and `pixel(point)` of a canvas
with `data-test-spline-canvas`. Give the renderer `preserveDrawingBuffer: true`, so that a test
can read the pixels.
