# Line

`Line` draws a line of 100,000 points or more, on WebGL2 or on a 2D canvas. It has the axes,
the pan, the zoom and the tooltip of [Scatter](scatter.md).

```gts
import { Line } from '@spline-ts/charts'

<template><Line @x={{xs}} @y={{ys}} @label='Signal' @lineWidth={{1.5}} /></template>
```

## Arguments

`Line` has the arguments of `Scatter`. In place of `@pointSize`, it has `@lineWidth`, in CSS
pixels.

## Test it

`LineHarness` has the methods of `ScatterHarness`:

```ts
const line = new LineHarness(ember())
await line.label.should.equal('Signal: 100,000 points')
await line.wheel({ x: 50_000, y: 50 }, -500)
await line.zoom().should.be.above(1)
```
