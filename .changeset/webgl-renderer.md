---
'@spline-ts/webgl': minor
---

The WebGL2 layer (WI-7, DEC-6). `createRenderer` draws instanced boxes, lines, bezier curves and
points with the viewport of the DOM layer. It gives null when the browser has no WebGL2.
`createCanvas2DRenderer` has the same API on a 2D canvas. Add `isWebGL2Supported`,
`parseCssColor` (with `oklch()`), the viewport helpers, the buffer helpers and `PointIndex`, a
uniform grid for the nearest point. The package has no side effect, so load it with a dynamic
import.
