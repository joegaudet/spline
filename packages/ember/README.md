# @spline-ts/ember

Spline for Ember: Flow, the node and edge layers, Handle, Background, Controls, MiniMap and the
editor parts.

Part of [Spline](https://joegaudet.com/spline/), an Ember Workbench tool.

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
