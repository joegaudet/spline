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

The statechart viewer of `@spline-ts/ember/switchyard`:

- `StatechartHarness`: `activeStateIds()` (the paths of the active states), `flashedEdgeIds()`
  (the edges of the transitions that flash now), `stateLabel(id)`, `edgeLabel(id)`,
  `contains(parent, child)` (the box of a compound state holds the box of a child) and
  `liveText()`. `state()` is `layout`, `ready` or `error`. `flow` is a `FlowHarness`.

Part of [Spline](https://joegaudet.com/spline/), an Ember Workbench tool. The plan is in
[docs/prd/2026-12-06-spline-plan](../../docs/prd/2026-12-06-spline-plan/index.html).

## The chart harnesses

Each chart of `@spline-ts/charts` has a harness. The host is the `data-test-spline-<chart>`
attribute of the chart.

- `SankeyHarness`: `nodeNames()`, `linkNames()`, `linkValues()`, `linkWidths()` and
  `linkWidthSpread()` (1 when each link width is in proportion to its value).
- `TreemapHarness`: `cellNames()` and `cellAreas()`.
- `SunburstHarness`: `arcNames()`.
- `ChordHarness`: `groupNames()` and `ribbonNames()`.
- `GanttHarness`: `taskNames()`, `dependencies()` and `connectedDependencies()` (the
  dependencies whose ends touch the two bars).
- All of them: `label()`, `role()`, `marks(kind)`, `markNames(kind)`, `tabStops()`,
  `activeName()` and `press(key)` for the roving tab stop.
- `ScatterHarness` and `LineHarness`: `label()`, `pointCount()`, `renderer()`, `viewport()`,
  `zoom()`, `xDomain()`, `yDomain()`, `tickValues(axis)`, `tooltipText()`,
  `tooltipAt(x, y)` (the tooltip one animation frame after the pointer comes to the values),
  `hover(point)`, `drag(from, dx, dy)`, `wheel(point, deltaY)`, `pinch(point, from, to)` and
  `pixel(point)`. The pointer actions send Pointer Events at a point of the plot, so they need
  a browser.
- `CanvasHarness`: `renderer()` and `pixel(point)` of a canvas with `data-test-spline-canvas`,
  for the tests of `@spline-ts/webgl`.
