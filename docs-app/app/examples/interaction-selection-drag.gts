import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { Flow, type Node } from '@spline-ts/ember'
import { updateNodes, type NodeChange } from '@spline-ts/core'

const VIEWPORT = { x: 24, y: 24, zoom: 1 }
const GRID: [number, number] = [10, 10]

const node = (id: string, x: number, y: number): Node => ({
  id,
  position: { x, y },
  data: { label: id.toUpperCase() },
  width: 100,
  height: 40,
})

export default class SelectionDrag extends Component {
  @tracked nodes: Node[] = [node('a', 0, 0), node('b', 200, 0), node('c', 200, 160)]

  onNodesChange = (changes: NodeChange<Node>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
  }

  get selected(): string {
    return (
      this.nodes
        .filter(n => n.selected)
        .map(n => n.id)
        .join(', ') || 'none'
    )
  }

  <template>
    <div class='example-flow'>
      <Flow
        @nodes={{this.nodes}}
        @onNodesChange={{this.onNodesChange}}
        @defaultViewport={{VIEWPORT}}
        @snapToGrid={{true}}
        @snapGrid={{GRID}}
        @helperLines={{true}}
        @ariaLabel='Selection and drag'
      />
    </div>
    <output data-test-selected>Selected: {{this.selected}}</output>
  </template>
}
