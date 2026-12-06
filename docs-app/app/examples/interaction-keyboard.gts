import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { Flow, type Edge, type FlowTexts, type Node } from '@spline-ts/ember'
import { updateEdges, updateNodes, type EdgeChange, type NodeChange } from '@spline-ts/core'

const VIEWPORT = { x: 24, y: 40, zoom: 1 }
const GRID: [number, number] = [20, 20]

// #region texts
const texts: Partial<FlowTexts> = {
  moved: (label, { x, y }) => `${label} is now at ${Math.round(x)}, ${Math.round(y)}.`,
  deleted: nodes => `Removed ${nodes} ${nodes === 1 ? 'step' : 'steps'}.`,
}
// #endregion

export default class KeyboardExample extends Component {
  @tracked nodes: Node[] = ['Plan', 'Build', 'Test', 'Ship'].map((label, i) => ({
    id: label.toLowerCase(),
    position: { x: i * 180, y: 60 },
    data: { label },
    ariaLabel: `Step ${i + 1}: ${label}`,
  }))

  @tracked edges: Edge[] = [
    { id: 'plan-build', source: 'plan', target: 'build' },
    { id: 'build-test', source: 'build', target: 'test' },
    { id: 'test-ship', source: 'test', target: 'ship' },
  ]

  onNodesChange = (changes: NodeChange<Node>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
  }

  onEdgesChange = (changes: EdgeChange<Edge>[]) => {
    this.edges = updateEdges(this.edges, changes)
  }

  <template>
    <div class='example-flow'>
      <Flow
        @nodes={{this.nodes}}
        @edges={{this.edges}}
        @onNodesChange={{this.onNodesChange}}
        @onEdgesChange={{this.onEdgesChange}}
        @snapGrid={{GRID}}
        @texts={{texts}}
        @defaultViewport={{VIEWPORT}}
        @ariaLabel='Release steps'
      />
    </div>
  </template>
}
