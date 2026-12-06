import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { Flow, type Edge, type Node } from '@spline-ts/ember'
import { Position, addEdge, updateNodes } from '@spline-ts/core'
import type { Connection, NodeChange } from '@spline-ts/core'

interface Signature {
  Args: {
    /** Called with each new connection, after the flow adds the edge. */
    onConnect?: (connection: Connection) => void
  }
}

const node = (id: string, label: string, x: number, y: number): Node => ({
  id,
  position: { x, y },
  data: { label },
  sourcePosition: Position.Right,
  targetPosition: Position.Left,
  width: 120,
  height: 40,
})

const VIEWPORT = { x: 24, y: 40, zoom: 1 }

/** An approval flow. The app gives it `@onConnect` to know each new connection. */
export default class ApprovalFlow extends Component<Signature> {
  @tracked nodes: Node[] = [
    node('request', 'Request', 0, 60),
    node('approve', 'Approve', 240, 0),
    node('reject', 'Reject', 240, 140),
  ]
  @tracked edges: Edge[] = [{ id: 'request-approve', source: 'request', target: 'approve' }]

  onNodesChange = (changes: NodeChange<Node>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
  }

  onConnect = (connection: Connection) => {
    this.edges = addEdge(connection, this.edges)
    this.args.onConnect?.(connection)
  }

  <template>
    <div class='example-flow'>
      <Flow
        @nodes={{this.nodes}}
        @edges={{this.edges}}
        @onNodesChange={{this.onNodesChange}}
        @onConnect={{this.onConnect}}
        @defaultViewport={{VIEWPORT}}
        @ariaLabel='Approval'
      />
    </div>
  </template>
}
