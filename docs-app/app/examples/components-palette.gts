import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { Flow, Palette, type Node, type PaletteItem } from '@spline-ts/ember'
import { updateNodes, type NodeChange } from '@spline-ts/core'

const VIEWPORT = { x: 0, y: 0, zoom: 1 }

// #region palette-items
const items: PaletteItem[] = [
  { type: 'input', label: 'Start', data: { label: 'Start' } },
  { type: 'default', label: 'Step', data: { label: 'Step' } },
  { type: 'output', label: 'End', data: { label: 'End' } },
]
// #endregion

export default class PaletteExample extends Component {
  @tracked nodes: Node[] = [
    { id: 'start', type: 'input', position: { x: 220, y: 40 }, data: { label: 'Start' } },
  ]

  onNodesChange = (changes: NodeChange<Node>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
  }

  <template>
    <div class='example-flow'>
      <Flow
        @nodes={{this.nodes}}
        @onNodesChange={{this.onNodesChange}}
        @defaultViewport={{VIEWPORT}}
        @ariaLabel='Palette'
        as |flow|
      >
        <Palette @flow={{flow}} @items={{items}} @label='Add a node' />
      </Flow>
    </div>
    <output data-test-count>Nodes: {{this.nodes.length}}</output>
  </template>
}
