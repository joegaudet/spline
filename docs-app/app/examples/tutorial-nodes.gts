import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { Flow, type Edge } from '@spline-ts/ember'
import { updateNodes, type NodeChange } from '@spline-ts/core'
import { firstEdges, firstNodes, type StepNode } from './workflow/kinds.ts'
import { nodeTypes } from './workflow/node.gts'

const VIEWPORT = { x: 16, y: 24, zoom: 0.85 }

/** Step 1: the custom node types, with a handle for each typed port. */
export default class TutorialNodes extends Component {
  @tracked nodes: StepNode[] = firstNodes()
  edges: Edge[] = firstEdges()

  onNodesChange = (changes: NodeChange<StepNode>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
  }

  <template>
    <div class='example-flow'>
      <Flow
        @nodes={{this.nodes}}
        @edges={{this.edges}}
        @nodeTypes={{nodeTypes}}
        @onNodesChange={{this.onNodesChange}}
        @defaultViewport={{VIEWPORT}}
        @ariaLabel='Workflow'
      />
    </div>
  </template>
}
