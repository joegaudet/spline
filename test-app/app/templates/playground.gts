import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import type { TOC } from '@ember/component/template-only'
import {
  Flow,
  Handle,
  NodeResizer,
  NodeToolbar,
  Palette,
  type Edge,
  type Node,
  type NodeProps,
} from '@spline-ts/ember'

const labelOf = (data: Record<string, unknown>) => String(data['label'] ?? '')

/** A node with the parts of an engaged node: a resizer and a toolbar. */
const StepNode: TOC<{ Args: NodeProps }> = <template>
  <Handle @type="target" @position="left" />
  <span>{{labelOf @data}}</span>
  {{#if @engaged}}
    <NodeResizer @minWidth={{80}} @minHeight={{30}} />
    <NodeToolbar @label="Actions">
      <button type="button">Run</button>
      <button type="button">Edit</button>
    </NodeToolbar>
  {{/if}}
  <Handle @type="source" @position="right" />
</template>

const nodeTypes = { step: StepNode }

const items = [
  { type: 'step', label: 'Step', data: { label: 'New step' } },
  { type: 'output', label: 'Output', data: { label: 'Done' } },
]
import {
  addEdge,
  updateEdges,
  updateNodes,
  type Connection,
  type EdgeChange,
  type NodeChange,
} from '@spline-ts/core'

/**
 * A plain flow to try the interaction by hand, and for the screenshots of a pull request. The
 * demos of M5 replace it.
 */
class Playground extends Component {
  @tracked nodes: Node[] = [
    { id: 'in', type: 'input', position: { x: 40, y: 40 }, data: { label: 'Webhook' } },
    { id: 'a', position: { x: 40, y: 160 }, data: { label: 'Parse JSON' } },
    {
      id: 'b',
      type: 'step',
      position: { x: 300, y: 170 },
      data: { label: 'Filter' },
      width: 120,
      height: 40,
      selected: true,
    },
    {
      id: 'g',
      type: 'group',
      position: { x: 520, y: 20 },
      data: { label: 'Retry' },
      width: 220,
      height: 150,
    },
    {
      id: 'k',
      parentId: 'g',
      extent: 'parent',
      position: { x: 30, y: 60 },
      data: { label: 'Wait 5 s' },
    },
    { id: 'out', type: 'output', position: { x: 150, y: 290 }, data: { label: 'Send email' } },
  ]
  @tracked edges: Edge[] = [
    { id: 'e1', source: 'in', target: 'a' },
    { id: 'e2', source: 'a', target: 'out', animated: true },
    { id: 'e3', source: 'b', target: 'out' },
    { id: 'e4', source: 'a', target: 'b' },
  ]

  onNodesChange = (changes: NodeChange<Node>[]) => (this.nodes = updateNodes(this.nodes, changes))
  onEdgesChange = (changes: EdgeChange<Edge>[]) => (this.edges = updateEdges(this.edges, changes))
  onConnect = (connection: Connection) => (this.edges = addEdge(connection, this.edges))

  <template>
    <main class="playground">
      <Flow
        @nodes={{this.nodes}}
        @nodeTypes={{nodeTypes}}
        @edges={{this.edges}}
        @onNodesChange={{this.onNodesChange}}
        @onEdgesChange={{this.onEdgesChange}}
        @onConnect={{this.onConnect}}
        @helperLines={{true}}
        @fitView={{true}}
        @ariaLabel="Playground flow"
        as |flow|
      >
        <flow.Background @variant="dots" />
        <flow.Controls />
        <flow.MiniMap @pannable={{true}} @zoomable={{true}} />
        <Palette @flow={{flow}} @items={{items}} />
      </Flow>
    </main>
  </template>
}

<template><Playground /></template>
