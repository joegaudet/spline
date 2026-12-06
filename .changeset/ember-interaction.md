---
'@spline-ts/ember': minor
'@spline-ts/core': minor
'@spline-ts/test-support': minor
---

Interaction, with touch (WI-5, WI-6, WI-8, WI-9, ADR-0001). The pane controller has one
listener for each event type on the pane, and a static node still has none. Pan and zoom with
d3-zoom, engaged nodes, click and Shift selection, a selection box (Shift and a drag, or a long
press with a finger), a drag of the selected nodes with snap to grid and helper lines, Escape to
cancel a drag, connect with `@isValidConnection`, and reconnect of an edge end. The focused node
is pinned in the culler. Flow yields an instance API (`fitView`, `zoomTo`,
`screenToFlowPosition`, `toObject` and more).

Core: `getHelperLines`, `clickSelection`, `snapMove`, `updateNodes`, `updateEdges`,
`getHandle` and `getClosestHandle`. d3-zoom listens for touch on each device. Test-support: the
pointer driver (`drag`, `tap`, `pinch`, `wheel`, `pressKey`), the gestures of `FlowHarness`,
`NodeHarness`, `HandleHarness` and `EdgeHarness`, and `WatchHarness` with `watch`.
