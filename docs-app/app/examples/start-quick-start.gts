import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { Flow, type Edge, type Node } from '@spline-ts/ember'
import { updateNodes, type NodeChange } from '@spline-ts/core'

const VIEWPORT = { x: 40, y: 24, zoom: 1 }

export default class QuickStart extends Component {
  // #region quick-start-state
  @tracked nodes: Node[] = [
    { id: 'start', type: 'input', position: { x: 0, y: 0 }, data: { label: 'Start' } },
    { id: 'work', position: { x: 0, y: 100 }, data: { label: 'Do the work' } },
    { id: 'done', type: 'output', position: { x: 0, y: 200 }, data: { label: 'Done' } },
  ]

  edges: Edge[] = [
    { id: 'start-work', source: 'start', target: 'work' },
    { id: 'work-done', source: 'work', target: 'done' },
  ]

  onNodesChange = (changes: NodeChange<Node>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
  }
  // #endregion

  <template>
    <div class='example-flow'>
      <Flow
        @nodes={{this.nodes}}
        @edges={{this.edges}}
        @onNodesChange={{this.onNodesChange}}
        @defaultViewport={{VIEWPORT}}
        @ariaLabel='Quick start'
      />
    </div>
  </template>
}
