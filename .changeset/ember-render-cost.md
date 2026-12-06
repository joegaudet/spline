---
'@spline-ts/ember': patch
'@spline-ts/core': minor
---

A smaller render cost for each node and edge. An edge renders only when both its nodes have
handles (`ShapeCache.placeable` in core). A measure does not render a node again: `@width` and
`@height` read a size tag of their own (`FlowState.nodeSize`), and `NodeStore.measure` tells
which nodes it moved. A node no longer has `visibility: hidden` before its measure, because the
measure comes before the first paint.
