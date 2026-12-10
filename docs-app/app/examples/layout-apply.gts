import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { on } from '@ember/modifier'
import { fn } from '@ember/helper'
import { waitForPromise } from '@ember/test-waiters'
import { Button } from '@ember-joinery/ember'
import { Flow, type Edge, type FlowApi, type Node } from '@spline-ts/ember'
import { updateNodes, type NodeChange, type XYPosition } from '@spline-ts/core'

const VIEWPORT = { x: 24, y: 24, zoom: 0.8 }

// #region row-layout
/** A small layout of the app: the nodes in a row, in the order of `nodes`. */
function rowLayout(nodes: readonly Node[]): { positions: Map<string, XYPosition> } {
  return { positions: new Map(nodes.map((node, i) => [node.id, { x: i * 180, y: 100 }])) }
}

/** waitForPromise lets the tests wait for the end of the animation. */
const arrange = (flow: FlowApi<Node>) =>
  waitForPromise(flow.applyLayout(rowLayout(flow.toObject().nodes)))
// #endregion

export default class LayoutApply extends Component {
  @tracked nodes: Node[] = ['Fetch', 'Parse', 'Check', 'Store'].map((label, i) => ({
    id: label.toLowerCase(),
    position: { x: (i % 2) * 60, y: i * 30 },
    data: { label },
    width: 150,
    height: 40,
  }))

  edges: Edge[] = [
    { id: 'fetch-parse', source: 'fetch', target: 'parse' },
    { id: 'parse-check', source: 'parse', target: 'check' },
    { id: 'check-store', source: 'check', target: 'store' },
  ]

  onNodesChange = (changes: NodeChange<Node>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
  }

  undo = (flow: FlowApi<Node>) => flow.undo()

  <template>
    <div class='example-flow'>
      <Flow
        @nodes={{this.nodes}}
        @edges={{this.edges}}
        @onNodesChange={{this.onNodesChange}}
        @defaultViewport={{VIEWPORT}}
        @ariaLabel='Layout'
        as |flow|
      >
        <div class='spline-panel spline-panel-top-right example-toolbar'>
          <Button
            @variant='outline'
            @size='sm'
            type='button'
            {{on 'click' (fn arrange flow)}}
          >Arrange in a row</Button>
          <Button
            @variant='outline'
            @size='sm'
            type='button'
            disabled={{if flow.canUndo false true}}
            {{on 'click' (fn this.undo flow)}}
          >Undo</Button>
        </div>
      </Flow>
    </div>
  </template>
}
