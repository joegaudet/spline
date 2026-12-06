import Component from '@glimmer/component'
import { htmlSafe, type SafeString } from '@ember/template'
import type Owner from '@ember/owner'
import { buildWaiter } from '@ember/test-waiters'
import { modifier } from 'ember-modifier'
import type { WithBoundArgs } from '@glint/template'
import {
  PanOnScrollMode,
  XYPanZoom,
  getViewportForBounds,
  type Connection,
  type CoordinateExtent,
  type EdgeBase,
  type EdgeChange,
  type NodeBase,
  type NodeChange,
  type NodeOrigin,
  type Padding,
  type PanZoomInstance,
  type Rect,
  type Viewport,
  type XYPosition,
} from '@spline-ts/core'
import '../styles/spline.css'
import EdgeLayer from './edge-layer.gts'
import NodeLayer from './node-layer.gts'
import FlowOverlays from './flow-overlays.gts'
import Background from './background.gts'
import Controls from './controls.gts'
import MiniMap from './minimap.gts'
import { FlowState, type FlowStateOptions } from '../flow-state.ts'
import { PaneController, type PaneControllerHost } from '../pane-controller.ts'
import type { Edge, EdgeTypes, Node, NodeTypes } from '../types.ts'

const paneWaiter = buildWaiter('@spline-ts/ember:pane-size')

/** The options of `fitView`. */
export interface FitViewOptions {
  /** The space around the nodes: pixels (`'20px'`), a part of the pane (`'10%'`), or a side each. */
  padding?: Padding
  /** The time of the move in milliseconds. 0 (the default) moves at once. */
  duration?: number
  /** Only these nodes. */
  nodes?: readonly string[]
  minZoom?: number
  maxZoom?: number
}

/** The instance API of a flow: the state and the methods. The parts of Flow take it as `@flow`. */
export interface FlowInstance<
  NodeType extends NodeBase = NodeBase,
  EdgeType extends EdgeBase = EdgeBase,
> {
  /** The state of the flow, for the parts of Flow (Background, Controls, MiniMap). */
  readonly state: FlowState<NodeType, EdgeType>
  /** The smallest zoom (`@minZoom`). */
  readonly minZoom: number
  /** The largest zoom (`@maxZoom`). */
  readonly maxZoom: number
  fitView(options?: FitViewOptions): Promise<void>
  zoomIn(options?: { duration?: number }): Promise<void>
  zoomOut(options?: { duration?: number }): Promise<void>
  zoomTo(zoom: number, options?: { duration?: number }): Promise<void>
  setViewport(viewport: Viewport, options?: { duration?: number }): Promise<void>
  getViewport(): Viewport
  /** A point of the page (client pixels) in flow units. */
  screenToFlowPosition(point: XYPosition): XYPosition
  /** A point in flow units in page pixels. */
  flowToScreenPosition(point: XYPosition): XYPosition
  getNode(id: string): NodeType | undefined
  getEdge(id: string): EdgeType | undefined
  /** The nodes, the edges and the viewport, to save. */
  toObject(): { nodes: NodeType[]; edges: EdgeType[]; viewport: Viewport }
}

/** The parts of Flow, with the flow bound: `<flow.Background />`. */
export interface FlowParts<NodeType extends NodeBase = NodeBase> {
  Background: WithBoundArgs<typeof Background, 'flow'>
  Controls: WithBoundArgs<typeof Controls, 'flow'>
  MiniMap: WithBoundArgs<typeof MiniMap<NodeType>, 'flow'>
}

/** What `Flow` yields: the instance API and the parts. */
export type FlowApi<
  NodeType extends NodeBase = NodeBase,
  EdgeType extends EdgeBase = EdgeBase,
> = FlowInstance<NodeType, EdgeType> & FlowParts<NodeType>

export interface FlowSignature<NodeType extends NodeBase, EdgeType extends EdgeBase> {
  Element: HTMLDivElement
  Args: {
    nodes?: readonly NodeType[]
    edges?: readonly EdgeType[]
    /** The node components by node type. They replace the built-in types of the same name. */
    nodeTypes?: NodeTypes<NodeType>
    /** The edge components by edge type. They replace the built-in types of the same name. */
    edgeTypes?: EdgeTypes<EdgeType>
    /** The first viewport. Read once, when the flow mounts. */
    defaultViewport?: Viewport
    /** The point of a node that its position gives. Read once. The default is `[0, 0]`. */
    nodeOrigin?: NodeOrigin
    /** The area that the nodes must stay in. Read once. */
    nodeExtent?: CoordinateExtent
    /** Raise a selected node over the others. Read once. The default is true. */
    elevateNodesOnSelect?: boolean
    /** The smallest zoom. Default 0.1. */
    minZoom?: number
    /** The largest zoom. Default 2. */
    maxZoom?: number
    /** Fit the view to the nodes when they have their sizes, once. */
    fitView?: boolean
    fitViewOptions?: FitViewOptions
    /** A drag on the pane pans. Default true. */
    panOnDrag?: boolean
    /** The wheel zooms. Default true. */
    zoomOnScroll?: boolean
    /** A pinch zooms. Default true. */
    zoomOnPinch?: boolean
    /** A double click zooms in. Default true. */
    zoomOnDoubleClick?: boolean
    /** The user can drag the nodes. Default true. */
    nodesDraggable?: boolean
    /** The user can connect the handles. Default true. */
    nodesConnectable?: boolean
    /** The user can select nodes and edges. Default true. */
    elementsSelectable?: boolean
    /** A drag puts the nodes on the grid of `@snapGrid`. */
    snapToGrid?: boolean
    /** The grid of a drag, in flow units. Default `[15, 15]`. */
    snapGrid?: [number, number]
    /** A drag of one node shows helper lines and snaps to the sides and the centers of the nodes. */
    helperLines?: boolean
    /** A connection snaps to a handle in this distance, in pixels. Default 20. */
    connectionRadius?: number
    /** The accessible name of the pane. Default "Flow". */
    ariaLabel?: string
    /** The changes of the nodes: sizes, positions and selection. The app applies them. */
    onNodesChange?: (changes: NodeChange<NodeType>[]) => void
    /** The changes of the edges: selection. The app applies them. */
    onEdgesChange?: (changes: EdgeChange<EdgeType>[]) => void
    /** A new connection from a drag between two handles. */
    onConnect?: (connection: Connection) => void
    /** A drag of the end of an edge to another handle. */
    onReconnect?: (edge: EdgeType, connection: Connection) => void
    /** Return false to refuse a connection. */
    isValidConnection?: (connection: Connection) => boolean
    /** Called with the viewport after each pan and zoom. */
    onViewportChange?: (viewport: Viewport) => void
    /** Called for each key press on the pane that the flow does not use. */
    onKeyDown?: (event: KeyboardEvent) => void
  }
  Blocks: { default: [FlowApi<NodeType, EdgeType>] }
}

const INFINITE_EXTENT: CoordinateExtent = [
  [Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY],
  [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY],
]

/**
 * A flow: the nodes and the edges of `@nodes` and `@edges`, in a pane with a viewport.
 *
 * Only the nodes and the edges that meet the view of the pane render (the culler of FlowState).
 * The first render has no nodes: a ResizeObserver gives the size of the pane before the first
 * paint, and the nodes in the view render then.
 *
 * The pane has the only listeners (DEC-5): the pane controller for the pointer, the keys and the
 * focus, and d3-zoom (the ported XYPanZoom) for the pan and the zoom.
 */
export default class Flow<
  NodeType extends NodeBase = Node,
  EdgeType extends EdgeBase = Edge,
> extends Component<FlowSignature<NodeType, EdgeType>> {
  /** The state of the flow. The node and edge layers read it. */
  readonly state: FlowState<NodeType, EdgeType>
  /** The instance API. */
  readonly api: FlowInstance<NodeType, EdgeType>
  #yielded: FlowApi<NodeType, EdgeType> | null = null

  #nodes: readonly NodeType[] | undefined
  #edges: readonly EdgeType[] | undefined
  #panZoom: PanZoomInstance | null = null
  #pane: HTMLElement | null = null
  #userSelectionActive = false
  #fitted = false

  constructor(owner: Owner, args: FlowSignature<NodeType, EdgeType>['Args']) {
    super(owner, args)
    const options: FlowStateOptions<NodeType> = {}
    if (args.defaultViewport) options.viewport = args.defaultViewport
    if (args.nodeOrigin) options.nodeOrigin = args.nodeOrigin
    if (args.nodeExtent) options.nodeExtent = args.nodeExtent
    if (args.elevateNodesOnSelect !== undefined)
      options.elevateNodesOnSelect = args.elevateNodesOnSelect
    this.state = new FlowState<NodeType, EdgeType>(options)
    this.api = this.#makeApi()
  }

  get minZoom(): number {
    return this.args.minZoom ?? 0.1
  }

  get maxZoom(): number {
    return this.args.maxZoom ?? 2
  }

  /**
   * Gives the state the nodes and the edges of the arguments. The store changes only for a new
   * array, so a second call with the same arguments does nothing.
   *
   * The template calls it first, as a helper: Glimmer runs it again when `@nodes` or `@edges`
   * changes, and before the elements after it, in the first render and in each update. The sync
   * dirties the tags of the changed nodes, so it must come before each read of a node in the
   * render. The layers get `this.state`, which has no tag: when `@nodes` changes, only the nodes
   * that changed render again (DEC-8).
   */
  sync = (nodes: readonly NodeType[] | undefined, edges: readonly EdgeType[] | undefined): void => {
    if (nodes !== this.#nodes) {
      this.#nodes = nodes
      this.state.setNodes(nodes ?? [])
    }
    if (edges !== this.#edges) {
      this.#edges = edges
      this.state.setEdges(edges ?? [])
    }
  }

  /** `empty`, `measuring` (until each node in the view has a size) or `ready`. */
  get status(): 'empty' | 'measuring' | 'ready' {
    if (!this.state.hasNodes) return 'empty'
    if (!this.state.nodesInitialized) return 'measuring'
    return 'ready'
  }

  /** `@fitView`: fits the view once, after the render where the flow is ready. */
  autoFit = modifier((_element: HTMLElement, [status]: ['empty' | 'measuring' | 'ready']) => {
    if (status !== 'ready' || !this.args.fitView || this.#fitted) return
    this.#fitted = true
    void this.api.fitView(this.args.fitViewOptions)
  })

  /** Gives the state the size of the pane, now and on each change. */
  observePane = modifier((pane: HTMLElement) => {
    // Tests wait for the first size: the nodes render after it.
    let token: unknown = paneWaiter.beginAsync()
    const settle = () => {
      if (token === null) return
      paneWaiter.endAsync(token)
      token = null
    }
    const observer = new ResizeObserver(([entry]) => {
      if (entry) this.state.setPaneSize(entry.contentRect.width, entry.contentRect.height)
      settle()
    })
    observer.observe(pane)
    return () => {
      observer.disconnect()
      settle()
    }
  })

  /** The pan and the zoom (d3-zoom) and the pane controller, on the pane element. */
  interact = modifier((pane: HTMLElement) => {
    this.#pane = pane
    const panZoom = XYPanZoom({
      domNode: pane,
      minZoom: this.minZoom,
      maxZoom: this.maxZoom,
      translateExtent: INFINITE_EXTENT,
      viewport: this.state.peekViewport(),
      onDraggingChange: () => undefined,
      onPanZoom: (_event, viewport) => this.args.onViewportChange?.(viewport),
    })
    this.#panZoom = panZoom
    this.#updatePanZoom()
    const controller = new PaneController(pane, this.#controllerHost())
    return () => {
      controller.destroy()
      panZoom.destroy()
      this.#panZoom = null
      this.#pane = null
    }
  })

  #updatePanZoom(): void {
    this.#panZoom?.update({
      noWheelClassName: 'nowheel',
      noPanClassName: 'spline-nopan',
      preventScrolling: true,
      panOnScroll: false,
      panOnDrag: this.args.panOnDrag ?? true,
      panOnScrollMode: PanOnScrollMode.Free,
      panOnScrollSpeed: 0.5,
      userSelectionActive: this.#userSelectionActive,
      zoomOnPinch: this.args.zoomOnPinch ?? true,
      zoomOnScroll: this.args.zoomOnScroll ?? true,
      zoomOnDoubleClick: this.args.zoomOnDoubleClick ?? true,
      zoomActivationKeyPressed: false,
      lib: 'spline',
      onTransformChange: ([x, y, zoom]) => this.state.setViewport({ x, y, zoom }),
      connectionInProgress: false,
      paneDragThreshold: 0,
    })
  }

  #controllerHost(): PaneControllerHost<NodeType, EdgeType> {
    // The getters read the arguments of Flow on each gesture, so a change applies at once.
    const flow = this as Flow<NodeType, EdgeType>
    return {
      get state() {
        return flow.state
      },
      // The lock of Controls turns off the three.
      get nodesDraggable() {
        return (flow.args.nodesDraggable ?? true) && !flow.state.locked
      },
      get nodesConnectable() {
        return (flow.args.nodesConnectable ?? true) && !flow.state.locked
      },
      get elementsSelectable() {
        return (flow.args.elementsSelectable ?? true) && !flow.state.locked
      },
      get snapGrid() {
        return flow.args.snapToGrid ? (flow.args.snapGrid ?? [15, 15]) : null
      },
      get helperLines() {
        return flow.args.helperLines ?? false
      },
      get connectionRadius() {
        return flow.args.connectionRadius ?? 20
      },
      onNodesChange: changes => flow.args.onNodesChange?.(changes),
      onEdgesChange: changes => flow.args.onEdgesChange?.(changes),
      onConnect: connection => flow.args.onConnect?.(connection),
      onReconnect: (edge, connection) => flow.args.onReconnect?.(edge, connection),
      isValidConnection: connection => flow.args.isValidConnection?.(connection) ?? true,
      pausePan: paused => {
        flow.#userSelectionActive = paused
        flow.#updatePanZoom()
        if (!paused) flow.#panZoom?.syncViewport(flow.state.peekViewport())
      },
      onKeyDown: event => flow.args.onKeyDown?.(event),
    }
  }

  /**
   * The object that Flow yields: the instance API, with the parts bound to it. The template
   * curries the parts; the first call puts them on the API object, so the yield is always the
   * same object.
   */
  withParts = (
    Background: FlowParts<NodeType>['Background'],
    Controls: FlowParts<NodeType>['Controls'],
    MiniMap: FlowParts<NodeType>['MiniMap'],
  ): FlowApi<NodeType, EdgeType> => {
    this.#yielded ??= Object.assign(this.api, { Background, Controls, MiniMap })
    return this.#yielded
  }

  #makeApi(): FlowInstance<NodeType, EdgeType> {
    const state = this.state
    const flow = this as Flow<NodeType, EdgeType>
    const move = async (viewport: Viewport, duration = 0) => {
      if (flow.#panZoom) await flow.#panZoom.setViewport(viewport, { duration })
      else state.setViewport(viewport)
    }
    const paneOrigin = () => {
      const pane = flow.#pane
      if (!pane) return { x: 0, y: 0, scale: 1 }
      const box = pane.getBoundingClientRect()
      return {
        x: box.left,
        y: box.top,
        scale: pane.offsetWidth > 0 ? box.width / pane.offsetWidth : 1,
      }
    }
    return {
      state,
      get minZoom() {
        return flow.minZoom
      },
      get maxZoom() {
        return flow.maxZoom
      },
      fitView: async (options = {}) => {
        const pane = state.paneSize
        if (!pane) return
        const ids = options.nodes ?? [...state.store.nodeLookup.keys()]
        let bounds: Rect | null = null
        for (const id of ids) {
          const node = state.store.nodeLookup.get(id)
          const box = state.nodeBox(id)
          if (!box || node?.hidden) continue
          if (!bounds) bounds = { ...box }
          else {
            const right = Math.max(bounds.x + bounds.width, box.x + box.width)
            const bottom = Math.max(bounds.y + bounds.height, box.y + box.height)
            bounds.x = Math.min(bounds.x, box.x)
            bounds.y = Math.min(bounds.y, box.y)
            bounds.width = right - bounds.x
            bounds.height = bottom - bounds.y
          }
        }
        if (!bounds) return
        const viewport = getViewportForBounds(
          bounds,
          pane.width,
          pane.height,
          options.minZoom ?? flow.minZoom,
          options.maxZoom ?? flow.maxZoom,
          options.padding ?? 0.1,
        )
        await move(viewport, options.duration)
      },
      zoomIn: async options => {
        await flow.#panZoom?.scaleBy(1.2, { duration: options?.duration ?? 0 })
      },
      zoomOut: async options => {
        await flow.#panZoom?.scaleBy(1 / 1.2, { duration: options?.duration ?? 0 })
      },
      zoomTo: async (zoom, options) => {
        await flow.#panZoom?.scaleTo(zoom, { duration: options?.duration ?? 0 })
      },
      setViewport: (viewport, options) => move(viewport, options?.duration),
      getViewport: () => state.viewport,
      screenToFlowPosition: point => {
        const origin = paneOrigin()
        const { x, y, zoom } = state.viewport
        return {
          x: ((point.x - origin.x) / origin.scale - x) / zoom,
          y: ((point.y - origin.y) / origin.scale - y) / zoom,
        }
      },
      flowToScreenPosition: point => {
        const origin = paneOrigin()
        const { x, y, zoom } = state.viewport
        return {
          x: origin.x + (point.x * zoom + x) * origin.scale,
          y: origin.y + (point.y * zoom + y) * origin.scale,
        }
      },
      getNode: id => state.store.nodeLookup.get(id)?.internals.userNode,
      getEdge: id => state.edgeLookup.get(id),
      toObject: () => ({
        nodes: [...state.store.nodeLookup.values()].map(node => ({
          ...node.internals.userNode,
          position: { ...node.position },
        })),
        edges: [...state.edgeLookup.values()].map(edge => ({ ...edge })),
        viewport: { ...state.viewport },
      }),
    }
  }

  get viewportStyle(): SafeString {
    const { x, y, zoom } = this.state.viewport
    return htmlSafe(`transform:translate(${x}px,${y}px) scale(${zoom})`)
  }

  <template>
    {{this.sync @nodes @edges}}
    <div class='spline' data-state={{this.status}} data-test-spline-flow ...attributes>
      <div
        class='spline-pane'
        role='application'
        aria-roledescription='flow'
        aria-label={{if @ariaLabel @ariaLabel 'Flow'}}
        tabindex='0'
        data-test-spline-pane
        {{this.observePane}}
        {{this.interact}}
        {{this.autoFit this.status}}
      >
        <div class='spline-viewport' style={{this.viewportStyle}} data-test-spline-viewport>
          <EdgeLayer @flow={{this.state}} @edgeTypes={{@edgeTypes}} />
          <NodeLayer
            @flow={{this.state}}
            @nodeTypes={{@nodeTypes}}
            @onNodesChange={{@onNodesChange}}
          />
          <FlowOverlays @flow={{this.state}} />
        </div>
        <FlowOverlays @flow={{this.state}} @pane={{true}} />
      </div>
      {{yield
        (this.withParts
          (component Background flow=this.api)
          (component Controls flow=this.api)
          (component MiniMap flow=this.api)
        )
      }}
    </div>
  </template>
}
