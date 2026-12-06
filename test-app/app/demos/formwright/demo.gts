// The node forms demo (WI-23): a price calculator. Each input node has a Formwright form. An
// edit of a field changes the data of its node with `updateNodeData` (one step of the history),
// and the edges carry the values to the calc nodes. Connect a node to another input to change
// the sum.
import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { on } from '@ember/modifier'
import { fn } from '@ember/helper'
import { Button } from '@ember-joinery/ember'
import { Flow, type Edge, type FitViewOptions, type FlowApi } from '@spline-ts/ember'
import {
  updateEdges,
  updateNodes,
  type Connection,
  type EdgeChange,
  type NodeChange,
} from '@spline-ts/core'
import { CalcNode, fieldNode } from './nodes.gts'
import {
  initialEdges,
  initialNodes,
  isValidConnection,
  propagate,
  type PriceNode,
} from './model.ts'
import FlowRef from './flow-ref.gts'
import './formwright.css'

export interface FormwrightDemoSignature {
  Args: {
    /** Snap the nodes to a grid of 20 pixels. Default false. */
    snapToGrid?: boolean
  }
}

export default class FormwrightDemo extends Component<FormwrightDemoSignature> {
  @tracked nodes: PriceNode[] = initialNodes()
  @tracked edges: Edge[] = initialEdges()
  /** The yielded flow, for `updateNodeData`. It is not tracked: no template reads it. */
  #flow: FlowApi<PriceNode> | null = null
  grid: [number, number] = [20, 20]
  /** Room at the top for the hint and the buttons. A zoom of 0.7 to 1: legible on a phone. */
  fit: FitViewOptions = {
    padding: { top: '56px', left: '16px', right: '16px', bottom: '16px' },
    minZoom: 0.7,
    maxZoom: 1,
  }

  /** An edit of a form: one step of the history. The values then go along the edges. */
  edit = (id: string, value: number | null) => {
    this.#flow?.updateNodeData(id, { value })
  }

  nodeTypes = { field: fieldNode(this.edit), calc: CalcNode }

  setFlow = (flow: FlowApi<PriceNode>) => {
    this.#flow = flow
  }

  onNodesChange = (changes: NodeChange<PriceNode>[]) => {
    this.nodes = propagate(updateNodes(this.nodes, changes), this.edges)
  }

  onEdgesChange = (changes: EdgeChange<Edge>[]) => {
    this.edges = updateEdges(this.edges, changes)
    this.nodes = propagate(this.nodes, this.edges)
  }

  /** A new edge to an input replaces the edge that the input had. */
  onConnect = (connection: Connection) => {
    const kept = this.edges.filter(
      edge => !(edge.target === connection.target && edge.targetHandle === connection.targetHandle),
    )
    this.edges = [
      ...kept,
      {
        id: `${connection.source}-${connection.target}-${connection.targetHandle ?? ''}`,
        source: connection.source,
        target: connection.target,
        targetHandle: connection.targetHandle ?? null,
      },
    ]
    this.nodes = propagate(this.nodes, this.edges)
  }

  isValidConnection = (connection: Connection) => isValidConnection(this.nodes, connection)

  reset = (flow: FlowApi<PriceNode>) => {
    this.nodes = initialNodes()
    this.edges = initialEdges()
    flow.clearHistory()
    void flow.fitView()
  }

  <template>
    <div class="fw-demo" data-test-demo="formwright">
      <Flow
        @nodes={{this.nodes}}
        @edges={{this.edges}}
        @nodeTypes={{this.nodeTypes}}
        @onNodesChange={{this.onNodesChange}}
        @onEdgesChange={{this.onEdgesChange}}
        @onConnect={{this.onConnect}}
        @isValidConnection={{this.isValidConnection}}
        @snapToGrid={{@snapToGrid}}
        @snapGrid={{this.grid}}
        @fitView={{true}}
        @fitViewOptions={{this.fit}}
        @maxZoom={{1.5}}
        @ariaLabel="A price calculator"
        as |flow|
      >
        <FlowRef @flow={{flow}} @onFlow={{this.setFlow}} />
        <p class="fw-hint">Hover or focus a node to edit its value. Connect Shipping to the input b
          of Grand total.</p>
        <div class="fw-bar" role="toolbar" aria-label="Calculator">
          <Button
            @size="sm"
            @variant="outline"
            disabled={{if flow.canUndo false true}}
            {{on "click" flow.undo}}
          >Undo</Button>
          <Button
            @size="sm"
            @variant="outline"
            disabled={{if flow.canRedo false true}}
            {{on "click" flow.redo}}
          >Redo</Button>
          <Button @size="sm" @variant="ghost" {{on "click" (fn this.reset flow)}}>Reset</Button>
        </div>
        <flow.Background @variant="dots" />
        <flow.Controls @position="bottom-left" />
      </Flow>
    </div>
  </template>
}
