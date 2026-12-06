import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { Flow, type Edge, type Node } from '@spline-ts/ember'
import { addEdge, updateEdges, updateNodes } from '@spline-ts/core'
import type { Connection, EdgeChange, NodeChange } from '@spline-ts/core'

const VIEWPORT = { x: 24, y: 40, zoom: 0.9 }

/** A small pipeline with the three parts of Flow: Background, Controls and MiniMap. */
export default class Introduction extends Component {
  @tracked nodes: Node[] = [
    { id: 'order', type: 'input', position: { x: 0, y: 80 }, data: { label: 'New order' } },
    { id: 'pay', position: { x: 200, y: 0 }, data: { label: 'Take payment' } },
    { id: 'stock', position: { x: 200, y: 160 }, data: { label: 'Check stock' } },
    { id: 'pack', position: { x: 400, y: 80 }, data: { label: 'Pack' } },
    { id: 'ship', type: 'output', position: { x: 600, y: 80 }, data: { label: 'Ship' } },
  ]

  @tracked edges: Edge[] = [
    { id: 'order-pay', source: 'order', target: 'pay' },
    { id: 'order-stock', source: 'order', target: 'stock' },
    { id: 'pay-pack', source: 'pay', target: 'pack' },
    { id: 'stock-pack', source: 'stock', target: 'pack' },
    { id: 'pack-ship', source: 'pack', target: 'ship', animated: true },
  ]

  onNodesChange = (changes: NodeChange<Node>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
  }

  onEdgesChange = (changes: EdgeChange<Edge>[]) => {
    this.edges = updateEdges(this.edges, changes)
  }

  onConnect = (connection: Connection) => {
    this.edges = addEdge(connection, this.edges)
  }

  <template>
    <div class='example-flow'>
      <Flow
        @nodes={{this.nodes}}
        @edges={{this.edges}}
        @onNodesChange={{this.onNodesChange}}
        @onEdgesChange={{this.onEdgesChange}}
        @onConnect={{this.onConnect}}
        @defaultViewport={{VIEWPORT}}
        @ariaLabel='Order pipeline'
        as |flow|
      >
        <flow.Background />
        <flow.Controls />
        <flow.MiniMap @width={{120}} @height={{80}} />
      </Flow>
    </div>
  </template>
}
