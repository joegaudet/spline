# @spline-ts/test-support

Harnessed harnesses for the Spline components: FlowHarness, NodeHarness, EdgeHarness and a harness for each chart.

The parts of Flow:

- `BackgroundHarness`: `variant()`, `gap()`, `patternOffset()`, `patternX()` and `patternY()`.
- `ControlsHarness`: `zoomIn()`, `zoomOut()`, `fitView()` and `toggleLock()` click a button.
  Give `{ pointerType: 'touch' }` for a tap. `isLocked()`, `isZoomInDisabled()`,
  `isZoomOutDisabled()`, `labels()` and `position()` read the controls.
- `MiniMapHarness`: `nodeCount()`, `viewportRect()` (the view in flow units), `label()`,
  `position()`, `dragBy(dx, dy, options)` and `wheel(deltaY)`.
- `FlowHarness.nodeInset()`: the smallest distance from a node to a side of the pane.

Part of [Spline](https://joegaudet.com/spline/), an Ember Workbench tool. The plan is in
[docs/prd/2026-12-06-spline-plan](../../docs/prd/2026-12-06-spline-plan/index.html).
