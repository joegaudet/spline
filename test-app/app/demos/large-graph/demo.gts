// A graph of 50,000 services. Far out, a canvas draws each node as a box and each edge as a line
// (the level of detail layer, WI-7). Zoom in: the nodes in the view mount as DOM, and the others
// stay on the canvas. The panel shows how many nodes the DOM has.
import Component from '@glimmer/component'
import { Flow, type Edge, type FlowApi, type Node } from '@spline-ts/ember'
import { makeGraph, type ServiceData } from './graph.ts'
import './large-graph.css'

export interface LargeGraphSignature {
  Args: {
    /** The node count. Default 50,000. */
    count?: number
    /** The zoom of the level of detail switch. Default 0.25. */
    threshold?: number
  }
}

const numberFormat = new Intl.NumberFormat('en')

export default class LargeGraphDemo extends Component<LargeGraphSignature> {
  #graph: { count: number; graph: ReturnType<typeof makeGraph> } | null = null

  /** The graph, made again only when the count changes. */
  get graph(): ReturnType<typeof makeGraph> {
    const count = this.args.count ?? 50_000
    if (this.#graph?.count !== count) this.#graph = { count, graph: makeGraph(count) }
    return this.#graph.graph
  }

  get threshold(): number {
    return this.args.threshold ?? 0.25
  }

  far = { x: 40, y: 40, zoom: 0.02 }

  format = (value: number) => numberFormat.format(value)

  <template>
    <div class="lg-demo" data-test-demo="large-graph">
      <Flow
        @nodes={{this.graph.nodes}}
        @edges={{this.graph.edges}}
        @defaultViewport={{this.far}}
        @minZoom={{0.005}}
        @lodThreshold={{this.threshold}}
        @nodesConnectable={{false}}
        @ariaLabel="A graph of services"
        as |flow|
      >
        <div class="lg-panel" role="status" aria-live="off">
          <span><b>{{this.format this.graph.nodes.length}}</b> nodes</span>
          <span><b>{{this.format (this.domCount flow)}}</b> in the DOM</span>
          <span>{{if flow.state.lodActive "Canvas layer" "DOM layer"}}</span>
          <span>zoom {{this.zoomText flow.state.viewport.zoom}}</span>
        </div>
        <flow.Controls />
      </Flow>
    </div>
  </template>

  zoomText = (zoom: number) => zoom.toFixed(3)

  domCount = (flow: FlowApi<Node<ServiceData>, Edge>) => flow.state.nodeIds().length
}
