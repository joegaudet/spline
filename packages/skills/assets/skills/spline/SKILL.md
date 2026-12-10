---
name: spline
description: Build and test flowcharts, node editors, statechart views and relational charts in Ember with Spline (@spline-ts/*). Use when you add or change a Flow, a custom node or edge, a layout, an import or export (Mermaid, DOT, JSON Canvas, ELK), a chart, or their tests.
---

# Spline

Spline is a port of `@xyflow/system` (the engine of React Flow) to Ember. A static node has no
event listener until the user engages it.

Guide: https://ember-workbench.dev/spline/guide/

## Install

```sh
pnpm add @spline-ts/core @spline-ts/ember
pnpm add -D @spline-ts/test-support
```

Spline needs ember-source 6.12 or later. `Flow` imports its own styles. Add `@spline-ts/layout`,
`@spline-ts/io` or `@spline-ts/charts` only when you use them.

## A flow

```gts
import { Flow, Handle, type Node, type NodeProps } from '@spline-ts/ember'
import type { TOC } from '@ember/component/template-only'

type Task = Node<{ label: string }, 'task'>

const TaskNode: TOC<{ Args: NodeProps<Task> }> = <template>
  <Handle @type='target' @position='left' />
  {{@node.data.label}}
  <Handle @type='source' @position='right' />
</template>

const nodeTypes = { task: TaskNode }

<template>
  <Flow @nodes={{@nodes}} @edges={{@edges}} @nodeTypes={{nodeTypes}} as |flow|>
    <flow.Background @variant='dots' />
    <flow.Controls />
    <flow.MiniMap />
  </Flow>
</template>
```

- Flow fills its parent. Give the parent a height.
- Flow is controlled. It does not change `@nodes` or `@edges`. Apply the changes, and give a
  new array:

```ts
import { addEdge, updateEdges, updateNodes } from '@spline-ts/core'

onNodesChange = changes => (this.nodes = updateNodes(this.nodes, changes))
onEdgesChange = changes => (this.edges = updateEdges(this.edges, changes))
onConnect = connection => (this.edges = addEdge(connection, this.edges))
```

- Flow finds changed nodes by object identity. Replace a changed node object; do not mutate it.
- Mount the interactive parts of a node (`NodeResizer`, `NodeToolbar`, buttons) only in
  `{{#if @engaged}}`. Do not put `{{on}}` or a modifier on a static node.
- The yielded `flow` has `fitView`, `zoomTo`, `setViewport`, `undo`, `redo`, `addNodes`,
  `deleteSelection`, `updateNodeData` and more. See the `@spline-ts/ember` README.

## Layout, import and export

```ts
import { layout } from '@spline-ts/layout'
import { elk } from '@spline-ts/layout/elk'
import { importMermaid, exportSvg } from '@spline-ts/io'

const result = importMermaid('flowchart LR\n  A[Start] --> B{OK?}')
const { positions } = await layout(result.nodes, result.edges, { engine: elk, direction: 'RIGHT' })
const svg = exportSvg(nodes, edges, { title: 'Order flow' })
```

When `result.needsLayout` is true, give the nodes to `layout()` before you show them.

## Statecharts and charts

- `StatechartViewer` from `@spline-ts/ember/switchyard` shows a Switchyard machine:
  `<StatechartViewer @machine={{fetch}} />`. It needs `@switchyard-ts/core`,
  `@spline-ts/layout` and `elkjs`.
- `@spline-ts/charts` has `Sankey`, `Treemap`, `Sunburst`, `Chord` and `Gantt`. Give each one
  a `@label`.

## Themes and demos

The parts and the charts use the Joinery tokens when the page has them. In guides, demos and
stories, use Joinery components for the controls around a flow, not raw `<button>` or `<input>`.

## Tests

Use the harnesses of `@spline-ts/test-support` and the `@harnessed-ts/should` matchers. Do not
query the DOM, and do not use `assert.dom`.

```ts
import { ember } from '@harnessed-ts/ember'
import { FlowHarness } from '@spline-ts/test-support'

const flow = new FlowHarness(ember())
await flow.state.should.equal('ready')
await flow.nodeTexts.should.deep.equal(['Request', 'Approve', 'Reject'])
const request = await flow.nodeWithId('request')
const reject = await flow.nodeWithId('reject')
await (await request.handleOf('source')).dragTo(await reject.handleOf('target'))
```

Other harnesses: `NodeHarness`, `EdgeHarness`, `HandleHarness`, `PaletteHarness`,
`ControlsHarness`, `MiniMapHarness`, `StatechartHarness` and one for each chart.
