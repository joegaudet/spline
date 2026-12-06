import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { Flow, type Node } from '@spline-ts/ember'
import { updateNodes, type NodeChange } from '@spline-ts/core'

export default class ControlsExample extends Component {
  @tracked nodes: Node[] = [
    { id: 'a', position: { x: 0, y: 0 }, data: { label: 'A' } },
    { id: 'b', position: { x: 600, y: 300 }, data: { label: 'B' } },
  ]
  @tracked locked = false

  onNodesChange = (changes: NodeChange<Node>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
  }

  onInteractiveChange = (interactive: boolean) => {
    this.locked = !interactive
  }

  <template>
    <div class='example-flow'>
      <Flow
        @nodes={{this.nodes}}
        @onNodesChange={{this.onNodesChange}}
        @minZoom={{0.25}}
        @maxZoom={{1.5}}
        @ariaLabel='Controls'
        as |flow|
      >
        <flow.Controls @position='top-left' @onInteractiveChange={{this.onInteractiveChange}} />
      </Flow>
    </div>
    <output data-test-locked>Locked: {{if this.locked 'yes' 'no'}}</output>
  </template>
}
