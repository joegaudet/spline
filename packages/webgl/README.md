# @spline-ts/webgl

The WebGL2 layer of Spline: instanced boxes, lines, curves and points for large graphs and large-data charts.

Part of [Spline](https://ember-workbench.dev/spline/), an Ember Workbench tool. The plan is in
[docs/prd/2026-12-06-spline-plan](../../docs/prd/2026-12-06-spline-plan/index.html).

## Load it on demand

The package has no side effect. Load it with a dynamic import, so that an app that does not use
it does not load it (NFR-6):

```ts
const webgl = await import('@spline-ts/webgl')
```

## The renderer (WI-7, DEC-6)

A small WebGL2 renderer of instanced quads. It does not use deck.gl or sigma.js. It makes one
draw call for all the lines, one for all the boxes and one for all the points.

```ts
import { createRenderer, createCanvas2DRenderer, parseCssColor } from '@spline-ts/webgl'

const renderer = createRenderer(canvas) // null when the browser has no WebGL2
if (!renderer) {
  // Use the DOM layer, or the 2D canvas renderer for a chart.
}
renderer.resize(800, 600, window.devicePixelRatio)
renderer.setBoxes(new Float32Array([x, y, w, h /* , … */]), { colors: [0.2, 0.4, 0.8, 1] })
renderer.setLines(new Float32Array([x1, y1, x2, y2 /* , … */]), { curve: true, width: 1 })
renderer.setViewport({ x: 0, y: 0, zoom: 1 })
renderer.draw()
renderer.destroy()
```

- `isWebGL2Supported(): boolean`. False in Node and in a browser with no WebGL2.
- `createRenderer(canvas, options?): Renderer | null`. It gives null when the canvas has no
  WebGL2 context. The options are `background`, `boxColor`, `lineColor`, `pointColor` (each an
  `RGBA`), and `preserveDrawingBuffer` (keep the drawing, so a test or an export can read it).
- `createCanvas2DRenderer(canvas, options?): Renderer | null`. The same API on a 2D canvas. It
  is slower. Use it when `createRenderer` gives null.

A `Renderer` has these members:

| Member                                                | What it does                                                                                                                                                         |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `setBoxes(boxes, { colors })`                         | The boxes: `x, y, w, h` for each box, in flow units.                                                                                                                 |
| `setLines(lines, { colors, width, curve, segments })` | The lines: `x1, y1, x2, y2` for each line. `width` is in CSS pixels at each zoom. `curve: true` draws a horizontal bezier curve of `segments` segments (default 16). |
| `setPoints(points, { sizes, colors })`                | The points: `x, y` for each point. `sizes` is the diameter in CSS pixels: one number, or one for each point.                                                         |
| `setViewport({ x, y, zoom })`                         | The viewport of the DOM layer: `screen = flow * zoom + (x, y)`.                                                                                                      |
| `resize(width, height, devicePixelRatio)`             | The size of the canvas in CSS pixels.                                                                                                                                |
| `draw()`                                              | Draws the lines, then the boxes, then the points. Call it after a change.                                                                                            |
| `destroy()`                                           | Frees the GPU buffers and the programs.                                                                                                                              |
| `kind`                                                | `webgl2` or `canvas2d`.                                                                                                                                              |
| `counts`                                              | The number of boxes, line segments and points.                                                                                                                       |

`colors` is one `RGBA` (`[r, g, b, a]`, each from 0 to 1) for all the items, or a
`Float32Array` with 4 floats for each item.

### For the LOD switch of Flow

The LOD switch of Flow uses the renderer as follows:

1. Load the package with a dynamic import when the zoom goes below the LOD threshold, or when
   the node count is large.
2. Put a canvas under the node layer. Call `createRenderer(canvas)`. If it gives null, keep the
   DOM layer.
3. Pack the nodes with `toBoxArray(rects)` and the edges with `toLineArray(segments)`. Give
   them to `setBoxes` and `setLines` (`curve: true` for bezier edges). Positions are in flow
   units: the renderer applies the viewport.
4. In the animation frame that moves the DOM viewport, call `setViewport(viewport)` and
   `draw()` with the same viewport. Then the two layers do not show different positions.
5. Read the colors from CSS custom properties with `getComputedStyle`, then convert them with
   `parseCssColor`.

## The helpers

- `parseCssColor(text): RGBA | null` reads hex, `rgb()`, `hsl()`, `oklab()`, `oklch()` (the
  format of the Joinery chart tokens) and the common named colors.
- `projectionMatrix(viewport, width, height)`, `flowToScreen(viewport, point)` and
  `screenToFlow(viewport, point)`: the viewport transform.
- `toBoxArray(rects)`, `toLineArray(segments)`, `polylineSegments(points)` and
  `tessellateCurves(lines, segments, colors?)` pack the buffers.
- `PointIndex`: a uniform grid of the points for a nearest-point lookup. A counting sort builds
  it, and a query looks only at the cells near the point.

```ts
const index = new PointIndex(points) // x, y, x, y, …
const nearest = index.nearest(x, y, maxDistance) // the point number, or -1
```
