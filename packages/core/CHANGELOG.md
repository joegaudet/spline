# @spline-ts/core

## 0.1.0

### Minor Changes

- 60e5762: The port of `@xyflow/system` 1.0.1: edge paths, bounds, viewport math, changes, handles, the
  resizer and minimap math, and the `XYPanZoom`, `XYHandle`, `XYResizer`, `XYMinimap` and `XYDrag`
  controllers. `NodeStore` replaces `adoptUserNodes`: it calculates again only the changed nodes
  and their descendants.
- 5d46f49: `Flow`, a read-only flow with static nodes and SVG edges (WI-4). Each node reads only its own
  Glimmer tag, so a change renders again only the changed nodes. A node element has no listener and
  no modifier: one ResizeObserver on the node layer measures all the nodes. `Handle`, the `default`,
  `input` and `output` nodes, and the `default`, `straight`, `step` and `smoothstep` edges.
  `NodeStore.measure` and its `keepMeasured` option in core. `FlowHarness`, `NodeHarness`,
  `EdgeHarness`, `HandleHarness` and `ElementProbe` in test-support.
