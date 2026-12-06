---
'@spline-ts/ember': minor
'@spline-ts/test-support': minor
---

The parts of Flow (WI-17). Flow yields `Background`, `Controls` and `MiniMap` with the flow
bound, so an app writes `<flow.Controls />`. Background is an SVG pattern of dots, lines or
crosses. It moves with the pan and the zoom. Controls has the zoom in, zoom out, fit view and
lock buttons. A tap with a finger works. The lock stops the drag, the connect and the select.
MiniMap shows all the nodes and the view. A drag on it pans the flow, and the wheel zooms. The
parts add no listener to a node element. The styles use the Joinery tokens when the page has
them, and the `.dark` scheme.

`FitViewOptions.padding` takes pixels (`'20px'`) and parts of the pane (`'10%'`). FlowState has
`locked`, `allNodeIds()` and a tag for the size of the pane.

Test-support: `BackgroundHarness`, `ControlsHarness`, `MiniMapHarness` and
`FlowHarness.nodeInset`.
