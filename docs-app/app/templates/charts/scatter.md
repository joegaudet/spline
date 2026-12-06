# Scatter

`Scatter` draws 100,000 points or more. It draws on WebGL2, or on a 2D canvas when the browser
has no WebGL2. The axes are SVG over the canvas, with d3-scale ticks.

```gts
import { Scatter } from '@spline-ts/charts'

const count = 100_000
const xs = new Float32Array(count)
const ys = new Float32Array(count)
for (let i = 0; i < count; i++) {
  xs[i] = i
  ys[i] = 20 + Math.random() * 80
}

<template><Scatter @x={{xs}} @y={{ys}} @label='Latency' @xLabel='time' @yLabel='ms' /></template>
```

- `@x` and `@y` are typed arrays (or arrays of numbers) of the same length.
- The chart loads `@spline-ts/webgl` with a dynamic import.
- A drag, or one finger, pans the plot. The wheel, or two fingers, zooms around the pointer.
- The tooltip shows the values of the nearest point in the next animation frame. A `PointIndex`
  finds the point.

## Arguments

| Argument               | Default     | Use                                     |
| ---------------------- | ----------- | --------------------------------------- |
| `@x`, `@y`             | none        | The values.                             |
| `@label`               | none        | The accessible name.                    |
| `@height`              | `320`       | The height, in pixels.                  |
| `@xDomain`, `@yDomain` | the data    | The ranges of the axes.                 |
| `@xLabel`, `@yLabel`   | none        | The names of the axes.                  |
| `@color`               | `--chart-1` | The color of the points.                |
| `@pointSize`           | none        | The diameter of a point, in CSS pixels. |
| `@format`              | none        | Writes a value for the tooltip.         |

## Test it

`ScatterHarness` reads `pointCount()`, `renderer()`, `viewport()`, `xDomain()`, `yDomain()`,
`tickValues(axis)` and `tooltipText()`. It sends Pointer Events with `hover(point)`,
`drag(from, dx, dy)`, `wheel(point, deltaY)` and `pinch(point, from, to)`:

```ts
const scatter = new ScatterHarness(ember())
await scatter.pointCount.should.equal(100_000)
await scatter.renderer.should.match(/^(webgl2|canvas2d)$/)
```
