---
'@spline-ts/ember': minor
'@spline-ts/test-support': minor
---

The level of detail (WI-7, FR-10). Below `@lodThreshold` (default 0.25 for a flow of 2,000 nodes
or more), a canvas draws each node as a box and each edge as a line, and only the pinned nodes
stay in the DOM. Flow loads `@spline-ts/webgl` with `import()` when the layer shows first. With
no WebGL2, the layer uses the 2D canvas renderer. `FlowHarness` reads the layer: `lodState`,
`lodBoxes`, `lodEdges` and `lodRenderer`.
