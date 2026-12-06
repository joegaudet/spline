import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { Flow, type Edge, type Node } from '@spline-ts/ember'
import { Position, addEdge, updateEdges, updateNodes } from '@spline-ts/core'
import type { Connection, EdgeChange, NodeChange } from '@spline-ts/core'

const VIEWPORT = { x: 32, y: 40, zoom: 1 }

const node = (id: string, label: string, x: number, y: number): Node => ({
  id,
  position: { x, y },
  data: { label },
  sourcePosition: Position.Right,
  targetPosition: Position.Left,
})

export default class ControlledFlow extends Component {
  // #region controlled
  @tracked nodes: Node[] = [
    node('a', 'Source A', 0, 0),
    node('b', 'Source B', 0, 120),
    node('c', 'Sink C', 260, 60),
  ]
  @tracked edges: Edge[] = [{ id: 'a-c', source: 'a', target: 'c' }]

  onNodesChange = (changes: NodeChange<Node>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
  }

  onEdgesChange = (changes: EdgeChange<Edge>[]) => {
    this.edges = updateEdges(this.edges, changes)
  }

  onConnect = (connection: Connection) => {
    this.edges = addEdge(connection, this.edges)
  }
  // #endregion

  get edgeList(): string {
    return this.edges.map(edge => `${edge.source} → ${edge.target}`).join(', ')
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
        @ariaLabel='Controlled flow'
      />
    </div>
    <output data-test-edge-list>Edges: {{this.edgeList}}</output>
  </template>
}
