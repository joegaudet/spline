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
import { runOrder } from './workflow/run.ts'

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

/** Step 6: Run walks the steps in order. */
export default class TutorialRun extends Component {
  @tracked nodes: StepNode[] = firstNodes()
  @tracked edges: Edge[] = firstEdges()
  @tracked saved: string | null = null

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

  undo = (flow: FlowApi<StepNode>) => flow.undo()

  save = (flow: FlowApi<StepNode>) => {
    const { nodes, edges } = flow.toObject()
    this.saved = JSON.stringify({ nodes, edges })
  }

  load = (flow: FlowApi<StepNode>) => {
    if (!this.saved) return
    const { nodes, edges } = JSON.parse(this.saved) as { nodes: StepNode[]; edges: Edge[] }
    flow.recordHistory()
    this.nodes = nodes
    this.edges = edges
  }

  // #region run
  @tracked log = ''

  run = () => {
    const order = runOrder(this.nodes, this.edges)
    const step = new Map(order.map((node, i) => [node.id, i + 1]))
    this.nodes = this.nodes.map(node => ({
      ...node,
      data: { ...node.data, done: step.get(node.id) },
    }))
    this.log = order.map(node => node.data.label).join(' → ')
  }
  // #endregion

  get savedText(): string {
    return this.saved ? `Saved ${this.saved.length} characters.` : 'Not saved.'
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
            {{on 'click' (fn this.save flow)}}
          >Save</Button>
          <Button
            @variant='outline'
            @size='sm'
            type='button'
            disabled={{if this.saved false true}}
            {{on 'click' (fn this.load flow)}}
          >Load</Button>
          <Button @variant='outline' @size='sm' type='button' {{on 'click' this.run}}>Run</Button>
        </div>
      </Flow>
    </div>
    <output data-test-saved>{{this.savedText}}</output>
    <output data-test-run>{{if this.log this.log 'Not run.'}}</output>
  </template>
}
