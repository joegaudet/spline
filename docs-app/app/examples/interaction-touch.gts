import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { Flow, type Edge, type Node } from '@spline-ts/ember'
import { Position, addEdge, updateNodes } from '@spline-ts/core'
import type { Connection, NodeChange } from '@spline-ts/core'

const VIEWPORT = { x: 24, y: 24, zoom: 1 }

const node = (id: string, x: number, y: number): Node => ({
  id,
  position: { x, y },
  data: { label: id.toUpperCase() },
  sourcePosition: Position.Right,
  targetPosition: Position.Left,
  width: 100,
  height: 40,
})

export default class TouchExample extends Component {
  @tracked nodes: Node[] = [node('a', 0, 0), node('b', 240, 0), node('c', 240, 160)]
  @tracked edges: Edge[] = []

  onNodesChange = (changes: NodeChange<Node>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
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
        @onConnect={{this.onConnect}}
        @defaultViewport={{VIEWPORT}}
        @ariaLabel='Touch'
        as |flow|
      >
        <flow.Controls />
      </Flow>
    </div>
  </template>
}
