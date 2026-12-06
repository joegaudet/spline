import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { Flow, type Edge, type Node } from '@spline-ts/ember'
import { updateNodes, type NodeChange } from '@spline-ts/core'

const VIEWPORT = { x: 40, y: 40, zoom: 1 }
const GRID: [number, number] = [20, 20]

export default class FlowArguments extends Component {
  @tracked nodes: Node[] = [
    { id: 'a', type: 'input', position: { x: 0, y: 0 }, data: { label: 'Input' } },
    { id: 'b', position: { x: 200, y: 100 }, data: { label: 'Default' } },
    { id: 'c', type: 'output', position: { x: 400, y: 200 }, data: { label: 'Output' } },
  ]

  edges: Edge[] = [
    { id: 'a-b', source: 'a', target: 'b' },
    { id: 'b-c', source: 'b', target: 'c', type: 'smoothstep' },
  ]

  onNodesChange = (changes: NodeChange<Node>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
  }

  <template>
    <div class='example-flow'>
      <Flow
        @nodes={{this.nodes}}
        @edges={{this.edges}}
        @onNodesChange={{this.onNodesChange}}
        @defaultViewport={{VIEWPORT}}
        @minZoom={{0.5}}
        @maxZoom={{1.5}}
        @snapToGrid={{true}}
        @snapGrid={{GRID}}
        @ariaLabel='Flow arguments'
        as |flow|
      >
        <flow.Background @variant='lines' @gap={{20}} />
        <flow.Controls />
      </Flow>
    </div>
  </template>
}
