---
'@spline-ts/ember': minor
'@spline-ts/core': minor
'@spline-ts/test-support': minor
---

The culler. `Flow` renders only the nodes and the edges in the view of the pane. A node that did
not render gets the size and the handles of a measured node of the same type, so an edge to it
goes to the correct side. At 5,000 nodes the mount takes 0.12 of the time of React Flow 13.
`cullNodes`, `cullEdges`, `viewRect` and `ShapeCache` in core. `EdgeHarness.sourcePoint` and
`targetPoint` in test-support.
