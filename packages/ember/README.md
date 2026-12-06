# @spline-ts/ember

Spline for Ember: Flow, the node and edge layers, Handle, Background, Controls, MiniMap and the
editor parts.

Part of [Spline](https://joegaudet.com/spline/), an Ember Workbench tool.

## Flow (WI-4)

In this version the flow is read-only: it renders the nodes, the edges and the handles. Pan,
zoom and the engaged nodes come with WI-5.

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

The flow fills its parent: give the parent a size.
