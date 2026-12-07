import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { on } from '@ember/modifier'
import { fn } from '@ember/helper'
import { Button } from '@ember-joinery/ember'
import { Flow, Palette, type Edge, type FlowApi, type PaletteItem } from '@spline-ts/ember'
import { addEdge, updateEdges, updateNodes } from '@spline-ts/core'
import type { Connection, EdgeChange, NodeChange, XYPosition } from '@spline-ts/core'
import {
  KINDS,
  firstEdges,
  firstNodes,
  isTypedConnection,
  type StepNode,
} from './workflow/kinds.ts'
import { nodeTypes } from './workflow/node.gts'

const VIEWPORT = { x: 150, y: 40, zoom: 0.75 }

const items: PaletteItem[] = Object.entries(KINDS).map(([type, kind]) => ({
  type,
  label: kind.label,
}))

const createNode = (item: PaletteItem, position: XYPosition, id: string): StepNode => ({
  id,
  type: item.type,
  position,
  data: { label: item.label },
})

/** Step 4: the toolbar undoes, redoes and deletes. */
export default class TutorialUndoDelete extends Component {
  @tracked nodes: StepNode[] = firstNodes()
  @tracked edges: Edge[] = firstEdges()

  onNodesChange = (changes: NodeChange<StepNode>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
  }

  onEdgesChange = (changes: EdgeChange<Edge>[]) => {
    this.edges = updateEdges(this.edges, changes)
  }

  isValidConnection = (connection: Connection) => isTypedConnection(this.nodes, connection)

  onConnect = (connection: Connection) => {
    this.edges = addEdge(connection, this.edges)
  }

  // #region history
  undo = (flow: FlowApi<StepNode>) => flow.undo()
  redo = (flow: FlowApi<StepNode>) => flow.redo()
  remove = (flow: FlowApi<StepNode>) => flow.deleteSelection()
  // #endregion

  get nothingSelected(): boolean {
    return !this.nodes.some(node => node.selected) && !this.edges.some(edge => edge.selected)
  }

  <template>
    <div class='example-flow'>
      <Flow
        @nodes={{this.nodes}}
        @edges={{this.edges}}
        @nodeTypes={{nodeTypes}}
        @onNodesChange={{this.onNodesChange}}
        @onEdgesChange={{this.onEdgesChange}}
        @onConnect={{this.onConnect}}
        @isValidConnection={{this.isValidConnection}}
        @defaultViewport={{VIEWPORT}}
        @ariaLabel='Workflow'
        as |flow|
      >
        <Palette @flow={{flow}} @items={{items}} @createNode={{createNode}} @label='Steps' />
        <div class='spline-panel spline-panel-top-right example-toolbar'>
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
          <Button
            @variant='outline'
            @size='sm'
            type='button'
            disabled={{this.nothingSelected}}
            {{on 'click' (fn this.remove flow)}}
          >Delete</Button>
        </div>
      </Flow>
    </div>
  </template>
}
