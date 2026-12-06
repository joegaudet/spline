// The hero of the Spline site: a workflow editor with typed ports. Drag a step from the palette,
// connect a port to a port of the same type, undo, lay out, and run the flow.
import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { on } from '@ember/modifier'
import { fn } from '@ember/helper'
import { Button } from '@ember-joinery/ember'
import { Flow, Palette, type Edge, type FitViewOptions, type FlowApi } from '@spline-ts/ember'
import {
  addEdge,
  updateEdges,
  updateNodes,
  type Connection,
  type EdgeChange,
  type NodeChange,
} from '@spline-ts/core'
import WorkflowNode from './workflow-node.gts'
import {
  PALETTE,
  initialEdges,
  initialSteps,
  isValidConnection,
  runOrder,
  type RunStatus,
  type Step,
} from './model.ts'
import './workflow.css'

const nodeTypes = { step: WorkflowNode }

const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** A phone: the workflow starts in one column, and the palette is under the flow. */
const narrow = () => typeof matchMedia === 'function' && matchMedia('(width <= 640px)').matches

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

export interface WorkflowDemoSignature {
  Args: {
    /** Snap the steps to a grid of 20 pixels. Default true. */
    snapToGrid?: boolean
    /** Show the helper lines of a drag. Default true. */
    helperLines?: boolean
    /** The time of one step of a run, in milliseconds. Default 450. */
    stepTime?: number
  }
}

export default class WorkflowDemo extends Component<WorkflowDemoSignature> {
  @tracked nodes: Step[] = initialSteps(narrow())
  @tracked edges: Edge[] = initialEdges()
  @tracked running = false

  palette = PALETTE
  grid: [number, number] = [20, 20]
  /** Room on the left for the palette, and at the top for the toolbar. */
  fit: FitViewOptions = narrow()
    ? { padding: { top: '100px', left: '16px', right: '16px', bottom: '80px' } }
    : { padding: { top: '60px', left: '150px', right: '30px', bottom: '30px' } }

  get snap(): boolean {
    return this.args.snapToGrid ?? true
  }

  get helpers(): boolean {
    return this.args.helperLines ?? true
  }

  onNodesChange = (changes: NodeChange<Step>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
  }

  onEdgesChange = (changes: EdgeChange<Edge>[]) => {
    this.edges = updateEdges(this.edges, changes)
  }

  onConnect = (connection: Connection) => {
    this.edges = addEdge(
      {
        ...connection,
        id: `e-${connection.source}-${connection.sourceHandle}-${connection.target}`,
      },
      this.edges,
    )
  }

  isValidConnection = (connection: Connection) => isValidConnection(this.nodes, connection)

  /** Sets the run status of nodes, out of the history: a run does not change the workflow. */
  #status(ids: readonly string[], status: RunStatus) {
    const set = new Set(ids)
    this.nodes = this.nodes.map(node =>
      set.has(node.id) ? { ...node, data: { ...node.data, status } } : node,
    )
  }

  #animate(sources: readonly string[], animated: boolean) {
    const set = new Set(sources)
    this.edges = this.edges.map(edge =>
      set.has(edge.source) && edge.animated !== animated ? { ...edge, animated } : edge,
    )
  }

  run = async () => {
    if (this.running) return
    this.running = true
    const time = reducedMotion() ? 0 : (this.args.stepTime ?? 450)
    this.#status(
      this.nodes.map(n => n.id),
      'idle',
    )
    try {
      for (const wave of runOrder(this.nodes, this.edges)) {
        this.#status(wave, 'running')
        this.#animate(wave, true)
        await wait(time)
        this.#status(wave, 'done')
      }
      await wait(time)
    } finally {
      this.#animate(
        this.nodes.map(n => n.id),
        false,
      )
      this.running = false
    }
  }

  layout = async (flow: FlowApi<Step>) => {
    // ELK, not d3-dag: d3-dag 2.0.0 bundles quote-js-string, and terser cannot minify it.
    const [{ layout }, { elk }] = await Promise.all([
      import('@spline-ts/layout'),
      import('@spline-ts/layout/elk'),
    ])
    const result = await layout(this.nodes, this.edges, {
      engine: elk,
      direction: 'RIGHT',
      spacing: { node: 40, layer: 80 },
    })
    await flow.applyLayout(result)
    await flow.fitView({ duration: reducedMotion() ? 0 : 300 })
  }

  reset = (flow: FlowApi<Step>) => {
    this.nodes = initialSteps(narrow())
    this.edges = initialEdges()
    flow.clearHistory()
    void flow.fitView()
  }

  <template>
    <div class="wf-demo" data-test-demo="workflow">
      <Flow
        @nodes={{this.nodes}}
        @edges={{this.edges}}
        @nodeTypes={{nodeTypes}}
        @onNodesChange={{this.onNodesChange}}
        @onEdgesChange={{this.onEdgesChange}}
        @onConnect={{this.onConnect}}
        @isValidConnection={{this.isValidConnection}}
        @snapToGrid={{this.snap}}
        @snapGrid={{this.grid}}
        @helperLines={{this.helpers}}
        @fitView={{true}}
        @fitViewOptions={{this.fit}}
        @ariaLabel="Workflow editor"
        as |flow|
      >
        <div class="wf-bar" role="toolbar" aria-label="Workflow">
          <Button @size="sm" disabled={{this.running}} {{on "click" this.run}}>Run</Button>
          <Button @size="sm" @variant="outline" {{on "click" (fn this.layout flow)}}>Lay out</Button>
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
          <Button @size="sm" @variant="outline" {{on "click" flow.deleteSelection}}>Delete</Button>
          <Button @size="sm" @variant="ghost" {{on "click" (fn this.reset flow)}}>Reset</Button>
        </div>
        <flow.Background @variant="dots" />
        <flow.Controls @position="bottom-left" />
        <flow.MiniMap @position="bottom-right" @pannable={{true}} />
        <Palette @flow={{flow}} @items={{this.palette}} @label="Steps" />
      </Flow>
    </div>
  </template>
}
