import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { Flow, type Edge, type Node } from '@spline-ts/ember'
import { Position, addEdge, type Connection } from '@spline-ts/core'

const VIEWPORT = { x: 24, y: 24, zoom: 1 }

const node = (id: string, label: string, x: number, y: number): Node => ({
  id,
  position: { x, y },
  data: { label },
  sourcePosition: Position.Right,
  targetPosition: Position.Left,
  width: 120,
  height: 40,
})

export default class ConnectExample extends Component {
  nodes: Node[] = [
    node('a', 'A', 0, 0),
    node('b', 'B', 0, 140),
    node('c', 'C', 260, 70),
    node('locked', 'Locked', 260, 200),
  ]

  @tracked edges: Edge[] = []

  // #region is-valid-connection
  isValidConnection = (connection: Connection) =>
    connection.source !== connection.target && connection.target !== 'locked'
  // #endregion

  onConnect = (connection: Connection) => {
    this.edges = addEdge(connection, this.edges)
  }

  get edgeList(): string {
    return this.edges.map(edge => `${edge.source} → ${edge.target}`).join(', ') || 'none'
  }

  <template>
    <div class='example-flow'>
      <Flow
        @nodes={{this.nodes}}
        @edges={{this.edges}}
        @onConnect={{this.onConnect}}
        @isValidConnection={{this.isValidConnection}}
        @defaultViewport={{VIEWPORT}}
        @ariaLabel='Connect'
      />
    </div>
    <output data-test-edge-list>Edges: {{this.edgeList}}</output>
  </template>
}
