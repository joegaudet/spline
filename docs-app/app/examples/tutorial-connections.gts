import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { Flow, type Edge } from '@spline-ts/ember'
import { addEdge, updateEdges, updateNodes } from '@spline-ts/core'
import type { Connection, EdgeChange, NodeChange } from '@spline-ts/core'
import { firstNodes, isTypedConnection, type StepNode } from './workflow/kinds.ts'
import { nodeTypes } from './workflow/node.gts'

const VIEWPORT = { x: 16, y: 24, zoom: 0.85 }

/** Step 2: the user connects the ports, and only ports of the same type connect. */
export default class TutorialConnections extends Component {
  @tracked nodes: StepNode[] = firstNodes()
  @tracked edges: Edge[] = []

  onNodesChange = (changes: NodeChange<StepNode>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
  }

  onEdgesChange = (changes: EdgeChange<Edge>[]) => {
    this.edges = updateEdges(this.edges, changes)
  }

  // #region connect
  isValidConnection = (connection: Connection) => isTypedConnection(this.nodes, connection)

  onConnect = (connection: Connection) => {
    this.edges = addEdge(connection, this.edges)
  }
  // #endregion

  <template>
    <div class='example-flow'>
      <Flow
        @nodes={{this.nodes}}
        @edges={{this.edges}}
        @nodeTypes={{nodeTypes}}
        @onNodesChange={{this.onNodesChange}}
        @onEdgesChange={{this.onEdgesChange}}
        @onConnect={{this.onConnect}}
        @isValidConnection={{this.isValidConnection}}
        @defaultViewport={{VIEWPORT}}
        @ariaLabel='Workflow'
      />
    </div>
    <output data-test-edge-count>Edges: {{this.edges.length}}</output>
  </template>
}
