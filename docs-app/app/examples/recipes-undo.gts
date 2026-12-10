import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { on } from '@ember/modifier'
import { fn } from '@ember/helper'
import { Button } from '@ember-joinery/ember'
import { Flow, type FlowApi, type Node } from '@spline-ts/ember'
import { updateNodes, type NodeChange } from '@spline-ts/core'

const VIEWPORT = { x: 24, y: 60, zoom: 1 }

export default class UndoRecipe extends Component {
  @tracked nodes: Node[] = [
    { id: 'a', position: { x: 0, y: 0 }, data: { label: 'Alpha' } },
    { id: 'b', position: { x: 200, y: 0 }, data: { label: 'Beta' } },
  ]

  onNodesChange = (changes: NodeChange<Node>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
  }

  // #region record-history
  /** A change of the app: record a step of the history first. */
  shout = (flow: FlowApi) => {
    flow.recordHistory()
    this.nodes = this.nodes.map(node => ({
      ...node,
      data: { ...node.data, label: String(node.data['label']).toUpperCase() },
    }))
  }

  /** updateNodeData records its own step. */
  rename = (flow: FlowApi) => flow.updateNodeData('b', { label: 'Gamma' })
  // #endregion

  undo = (flow: FlowApi) => flow.undo()
  redo = (flow: FlowApi) => flow.redo()

  <template>
    <div class='example-flow'>
      <Flow
        @nodes={{this.nodes}}
        @onNodesChange={{this.onNodesChange}}
        @defaultViewport={{VIEWPORT}}
        @ariaLabel='History'
        as |flow|
      >
        <div class='spline-panel spline-panel-top-left example-toolbar'>
          <Button
            @variant='outline'
            @size='sm'
            type='button'
            {{on 'click' (fn this.shout flow)}}
          >Upper case</Button>
          <Button
            @variant='outline'
            @size='sm'
            type='button'
            {{on 'click' (fn this.rename flow)}}
          >Rename B</Button>
          <Button
            @variant='outline'
            @size='sm'
            type='button'
            disabled={{if flow.canUndo false true}}
            {{on 'click' (fn this.undo flow)}}
          >Undo</Button>
          <Button
            @variant='outline'
            @size='sm'
            type='button'
            disabled={{if flow.canRedo false true}}
            {{on 'click' (fn this.redo flow)}}
          >Redo</Button>
        </div>
      </Flow>
    </div>
  </template>
}
