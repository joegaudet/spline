import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { Flow, type Edge, type Node } from '@spline-ts/ember'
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
    { id: 'a', position: { x: 40, y: 160 }, data: { label: 'Parse JSON' }, selected: true },
    { id: 'b', position: { x: 260, y: 160 }, data: { label: 'Filter' } },
    { id: 'out', type: 'output', position: { x: 150, y: 290 }, data: { label: 'Send email' } },
  ]
  @tracked edges: Edge[] = [
    { id: 'e1', source: 'in', target: 'a' },
    { id: 'e2', source: 'a', target: 'out', animated: true },
    { id: 'e3', source: 'b', target: 'out', selected: true },
  ]

  onNodesChange = (changes: NodeChange<Node>[]) => (this.nodes = updateNodes(this.nodes, changes))
  onEdgesChange = (changes: EdgeChange<Edge>[]) => (this.edges = updateEdges(this.edges, changes))
  onConnect = (connection: Connection) => (this.edges = addEdge(connection, this.edges))

  <template>
    <main class="playground">
      <Flow
        @nodes={{this.nodes}}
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
      </Flow>
    </main>
  </template>
}

<template><Playground /></template>
