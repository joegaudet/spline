---
'@spline-ts/core': minor
---

The port of `@xyflow/system` 1.0.1: edge paths, bounds, viewport math, changes, handles, the
resizer and minimap math, and the `XYPanZoom`, `XYHandle`, `XYResizer`, `XYMinimap` and `XYDrag`
controllers. `NodeStore` replaces `adoptUserNodes`: it calculates again only the changed nodes
and their descendants.
