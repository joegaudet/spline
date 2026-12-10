# @spline-ts/ember

Spline for Ember: Flow, the node and edge layers, Handle, Background, Controls, MiniMap and the
editor parts.

Part of [Spline](https://ember-workbench.dev/spline/), an Ember Workbench tool.

## Flow

Flow renders the nodes, the edges and the handles, and the user edits them: pan, zoom, select,
drag and connect, with a mouse, a pen or a finger.

```gts
import { Flow, Handle, type Edge, type Node, type NodeProps } from '@spline-ts/ember'
import type { TOC } from '@ember/component/template-only'

type Task = Node<{ label: string }, 'task'>

const TaskNode: TOC<{ Args: NodeProps<Task> }> = <template>
  <Handle @type='target' @position='left' />
  {{@node.data.label}}
  <Handle @type='source' @position='right' />
</template>

const nodeTypes = { task: TaskNode }

<template><Flow @nodes={{@nodes}} @edges={{@edges}} @nodeTypes={{nodeTypes}} /></template>
```

- **`@nodes` and `@edges`.** Give a new array when the graph changes. Flow finds the changed
  nodes by object identity, and only those nodes render again (DEC-8).
- **Node types.** `@nodeTypes` maps a type to a component that gets `NodeProps`. The built-in
  types are `default`, `input` and `output`. A node with an unknown type is a `default` node.
- **Edge types.** `@edgeTypes` maps a type to a component that gets `EdgeProps`. The built-in
  types are `default` (bezier), `straight`, `step` and `smoothstep`. A custom edge computes its
  path and renders `BaseEdge`.
- **Static nodes.** A node element has no event listener and no modifier (FR-2). One
  ResizeObserver on the node layer measures all the nodes before the first paint.
- **Sizes.** `@onNodesChange` gets a dimension change for each new size. A measure does not
  render a node again. Only a node component that uses `@width` or `@height` renders again.
- **Culling.** Only the nodes and the edges in the view of the pane render. The size of a node
  that did not render comes from a measured node of the same type. An edge to a node out of the
  view goes to the handle that the node will have. Selected and dragged nodes always render.
- **State.** The flow element has `data-state`: `empty` with no nodes, `measuring` until each
  node in the view has a size, then `ready`.

## Interaction (WI-5, WI-6, WI-8, WI-9)

Flow is controlled, as React Flow is. It does not change `@nodes` or `@edges`. It calls
`@onNodesChange` and `@onEdgesChange` with changes, and the app applies them:

```gts
import { tracked } from '@glimmer/tracking'
import { addEdge, updateEdges, updateNodes } from '@spline-ts/core'

class Editor {
  @tracked nodes = [...]
  @tracked edges = [...]
  onNodesChange = changes => (this.nodes = updateNodes(this.nodes, changes))
  onEdgesChange = changes => (this.edges = updateEdges(this.edges, changes))
  onConnect = connection => (this.edges = addEdge(connection, this.edges))
}
```

- **One listener for each event type, on the pane (DEC-5).** The pane controller finds the
  node, the handle or the edge from the event target. A static node has no listener (FR-2).
- **Pan and zoom.** A drag on the pane pans. The wheel and a pinch zoom, between `@minZoom`
  and `@maxZoom`. `@panOnDrag`, `@zoomOnScroll`, `@zoomOnPinch` and `@zoomOnDoubleClick` turn
  them off.
- **Engaged nodes.** A node under the pointer, with focus, or selected is engaged. It gets the
  class `engaged` and `@engaged`. Mount the interactive parts of a node only when `@engaged` is
  true.
- **Selection.** A click selects a node or an edge. Shift adds to the selection. A click on the
  pane clears it. Shift and a drag on the pane draw a selection box. With a finger, press the
  pane for 500 ms, then move.
- **Drag.** A drag moves the selected nodes. In each frame it writes the transform of the node
  elements and the edges of these nodes. At the end, `@onNodesChange` gets one call with a
  position change for each node. Escape puts the nodes back. `@snapToGrid` and `@snapGrid`
  snap the nodes to a grid. `@helperLines` shows lines at the sides and the centers of the other
  nodes, and snaps to them.
- **Connect.** A drag from a handle draws a connection line. A drop on a handle of the other
  type calls `@onConnect`. `@isValidConnection` can refuse a connection: the handle shows the
  invalid state. With a finger, the controller finds the handle under the finger.
- **Reconnect.** A selected edge shows a point at each end. A drag of a point to another handle
  calls `@onReconnect` with the edge and the new connection.
- **Pinned nodes.** The selected nodes, the focused node and the nodes of a drag always render,
  in the view or out of it.
- **Touch (ADR-0001).** The pane has `touch-action: none`: a finger on the flow does not scroll
  the page.

Flow yields an instance API: `fitView`, `zoomIn`, `zoomOut`, `zoomTo`, `setViewport`,
`getViewport`, `screenToFlowPosition`, `flowToScreenPosition`, `getNode`, `getEdge` and
`toObject`. `@fitView` fits the view once, when the nodes have their sizes.

The flow fills its parent: give the parent a size.

## The editor (WI-10, WI-11, WI-12)

Each user action is one step of the undo history. The flow gives the changes of each step to
`@onNodesChange` and `@onEdgesChange`, as for a gesture.

| Key                            | Action                                                      |
| ------------------------------ | ----------------------------------------------------------- |
| Arrow keys                     | Move the focus to the nearest node in that direction.       |
| Shift and an arrow key         | Move the selected nodes (or the focused node) a grid step.  |
| Enter or Space                 | Select the focused node. With Shift, add it.                |
| Delete or Backspace            | Delete the selection, with the edges of the deleted nodes.  |
| Ctrl+Z, Ctrl+Shift+Z or Ctrl+Y | Undo, redo. Cmd on macOS.                                   |
| Ctrl+C, Ctrl+X, Ctrl+V         | Copy, cut, and paste at the pointer.                        |
| Ctrl+A                         | Select all the nodes.                                       |
| Ctrl+G, Ctrl+Shift+G           | Put the selection in a group, take the nodes out of a group |
| Escape                         | Clear the selection, or cancel a gesture.                   |

- **NodeResizer.** Put it in a node component, in `{{#if @engaged}}`. A drag of a corner or a
  side resizes the node. `@minWidth`, `@minHeight`, `@maxWidth` and `@maxHeight` limit it. It has
  no listener: the pane controller does the resize.
- **NodeToolbar.** Put it in a node component, in `{{#if @engaged}}`. Its buttons can have
  listeners, because only an engaged node mounts them. A press in the toolbar does not start a
  drag. `@position` is `top` (default), `right`, `bottom` or `left`.
- **Palette.** `<Palette @flow={{flow}} @items={{this.items}} />` in the block of Flow. A drag of
  an item to the pane drops a new node there, with a mouse or a finger. Enter, Space or a tap
  adds the node in the middle of the view. `@createNode` makes the node of an item.
- **Groups and sub-flows (FR-7).** A node with `parentId` moves with its parent. With `extent:
'parent'`, it stays in its parent. The built-in `group` node has a button that collapses it.
  A collapsed group (`data.collapsed`) hides its children, and an edge to a child goes to the
  group.
- **Keyboard and screen readers (FR-13).** The flow is one tab stop: one node has
  `tabindex="0"`. Each node has `role="group"` and an accessible name (`ariaLabel`, then
  `data.label`, then the id). A live region tells each move, connection, deletion and paste.
  `@texts` changes these texts, for a translation.
- **API.** The yielded flow has `undo`, `redo`, `canUndo`, `canRedo`, `recordHistory`,
  `addNodes`, `deleteSelection`, `updateNodeData`, `copy`, `paste`, `groupSelection`,
  `ungroupSelection`, `toggleCollapse`, `uniqueId`, `setCenter` and `viewCenter`.

## Background, Controls and MiniMap (WI-17)

Flow yields its parts with the flow bound. Put them in the block of Flow:

```gts
<template>
  <Flow @nodes={{@nodes}} @edges={{@edges}} as |flow|>
    <flow.Background @variant='dots' />
    <flow.Controls />
    <flow.MiniMap @pannable={{true}} @zoomable={{true}} />
  </Flow>
</template>
```

The package also exports `Background`, `Controls` and `MiniMap`. Use them with `@flow`, the
yielded API: `<Background @flow={{flow}} />`. The parts add no listener to a node element
(FR-2).

- **Background.** An SVG pattern under the pane. It moves with the pan and the zoom.
  - `@variant`: `dots` (the default), `lines` (a grid) or `cross`.
  - `@gap`: the space between two marks in flow units, or `[x, y]`. Default 20.
  - `@size`: the size of a mark. Default 1, and 6 for `cross`.
  - `@lineWidth`: the width of a line. Default 1.
  - `@color`: the color of the marks. Default: the token `--spline-background-pattern`.
  - `@offset`: moves the pattern, in flow units, or `[x, y]`. Default 0.
- **Controls.** A group of buttons: zoom in, zoom out, fit view and lock.
  - Each button is a `<button type="button">` with an accessible name and an SVG icon.
  - Zoom in is disabled at `@maxZoom` of Flow. Zoom out is disabled at `@minZoom`.
  - The fit view button calls `fitView(@fitViewOptions)`.
  - The lock button is a toggle (`aria-pressed`). When the lock is on, the user cannot drag,
    connect or select. `@onInteractiveChange` gets true when the flow is editable again, and false when it is locked. `flow.state.locked` has it.
  - `@position`: `bottom-left` (the default), `top-left`, `top-right` or `bottom-right`.
  - `@showZoom`, `@showFitView` and `@showInteractive` remove buttons. The block adds buttons.
  - A tap with a finger acts at once, on `pointerup`. A press on a button does not pan.
- **MiniMap.** All the nodes as rects, also the nodes out of the view. A mask shows the view.
  - `@pannable`: a drag on the minimap pans the flow. `@inversePan` turns the direction.
  - `@zoomable`: the wheel on the minimap zooms the flow. `@zoomStep` sets the step. Default 10.
  - `@nodeColor` and `@nodeStrokeColor`: a color, or a function of the node.
  - `@nodeBorderRadius`, `@nodeStrokeWidth`, `@maskColor` and `@maskStrokeColor`.
  - `@ariaLabel`: the accessible name. Default "Mini map".
  - `@position`: `bottom-right` (the default) or another corner. `@width` and `@height` set the
    size. Default 200 by 150 pixels.
  - A node rect reads only the tags of its node. The mask reads the viewport tag. So a pan
    renders only the mask.

### Themes

The parts use custom properties on `.spline`. The `.dark` scheme changes them. The controls use
the tokens of Joinery when the page has them (`--background`, `--foreground`, `--border`,
`--muted`, `--ring` and `--radius`), so they look like the outline buttons of Joinery. Without
Joinery, they use their own values. Change these properties to change the look:
`--spline-background-pattern`, `--spline-panel-background`, `--spline-panel-color`,
`--spline-panel-border`, `--spline-panel-hover`, `--spline-panel-ring`,
`--spline-panel-radius`, `--spline-minimap-background`, `--spline-minimap-node`,
`--spline-minimap-node-stroke`, `--spline-minimap-mask` and `--spline-minimap-mask-stroke`.

The `padding` of `FitViewOptions` is pixels (`'20px'`), a part of the pane (`'10%'`), or an
object with a value for each side.

## The statechart viewer (FR-14, WI-19)

`@spline-ts/ember/switchyard` shows a [Switchyard](https://ember-workbench.dev/switchyard/) machine as
a flow. Each state is a node, and each transition is an edge with its event. The viewer shows the
active states, and the edge of each transition that the machine takes flashes.

```gts
import { StatechartViewer } from '@spline-ts/ember/switchyard'
import { Fetch } from './machines/fetch'

const fetch = new Fetch()

<template>
  <StatechartViewer @machine={{fetch}} as |flow|>
    <flow.Controls />
  </StatechartViewer>
</template>
```

Install the peers. They are optional peers of `@spline-ts/ember`: only this entry uses them, and
the main entry does not import it.

```bash
npm install @switchyard-ts/core @spline-ts/layout elkjs
```

### Arguments

- `@machine`: a Machine instance, a Machine class, or a plain machine config (`toConfig()`).
  The viewer follows an instance.
- `@actor`: the running machine to follow, when `@machine` is a class or a config. A Machine
  instance or an interpreter of `createInterpreter()`.
- `@snapshot`: the active states when the viewer follows no machine (`{ configuration }`, as
  `machine.snapshot()` gives it).
- `@direction`: `RIGHT` (the default), `LEFT`, `DOWN` or `UP`.
- `@editable`: true lets the user drag the states. Default false: the viewer is read-only.
- `@flashDuration`: how long the edge of a taken transition keeps its flash, in ms. Default 600.
- `@engine`: a layout engine. Default: ELK (`@spline-ts/layout/elk`).
- `@ariaLabel`: the accessible name of the flow. Default "Statechart".

The viewer yields the flow, as Flow does: put `<flow.Controls />`, `<flow.Background />` or
`<flow.MiniMap />` in its block. Pan, zoom and select work as in each Flow.

### What the viewer shows

- **States.** The id of a node is the path of its state (`loading.fetching`). A compound state
  is a group node, and its children have `parentId`. A parallel state is a group with the tag
  "parallel", and each region is a group with a dashed border. A final state has a double
  border. A history state shows `H` (or `H*` for deep history).
- **Markers.** A compound state (and the machine) has an initial marker, a dot with an edge to
  its initial state. A transition of the machine itself (with no `from`) starts at an "any
  state" marker.
- **Transitions.** Each transition with a target is an edge. Its label is the event and the
  guard name: `pause [canPause]`, `after 700ms`, `always`, `done: load` or `error: load`. A
  transition back against the layout goes around its states at right angles. A transition to
  its own state is a loop.
- **Active states.** The node of each active state, and of its parents, has the class
  `spline-sc-active` and the accent color (`--spline-accent`). Its accessible name ends with
  "active": "loading, compound state, active". A live region tells the active states.
- **Taken transitions.** The interpreter tells each microstep (`machine.inspect()`). The edge of
  each transition in it gets the class `spline-sc-taken` for `@flashDuration` ms, and its CSS
  animation runs (`--spline-sc-flash`, 600ms). With `prefers-reduced-motion`, the edge has the
  accent color with no animation.

### The layout

ELK lays out the machine in a worker (layered, with `elk.hierarchyHandling: INCLUDE_CHILDREN`).
The `sizes` of the result give the size of each compound state. Then:

- Each compound state gets room for its header (28 px) and for the transitions back under its
  children. The nodes under a compound state that grew move down.
- ELK reads its spacing options only on the top level. So each state gets a margin on each side
  along the layout, for the labels of the transitions in a compound state.
- A walk from the initial markers turns each edge back to a state on its path, for the layout
  only. So the states come in the order that the machine enters them.

### Other exports

`machineGraph(config, { direction })` gives the nodes and the edges of a machine config.
`activeStateIds(configuration)`, `takenEdgeIds(edges, microstep)`, `markActive`, `markFlashed`,
`acyclicEdges`, `fitHeaders`, `placeNodes`, `withSpans` and `layoutStatechart` are the steps of
the viewer, for an app that draws its own statechart. `StateNode`, `StateGroupNode`,
`MarkerNode` and `TransitionEdge` are the node and edge components.

In tests, `StatechartHarness` of `@spline-ts/test-support` reads `activeStateIds()`,
`flashedEdgeIds()`, `stateLabel(id)`, `edgeLabel(id)`, `contains(parent, child)` and
`liveText()`. Its `flow` is a `FlowHarness`.
