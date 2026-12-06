import Component from '@glimmer/component'
import { htmlSafe, type SafeString } from '@ember/template'
import type Owner from '@ember/owner'
import { buildWaiter } from '@ember/test-waiters'
import { modifier } from 'ember-modifier'
import type {
  CoordinateExtent,
  EdgeBase,
  NodeBase,
  NodeChange,
  NodeOrigin,
  Viewport,
} from '@spline-ts/core'
import '../styles/spline.css'
import EdgeLayer from './edge-layer.gts'
import NodeLayer from './node-layer.gts'
import { FlowState, type FlowStateOptions } from '../flow-state.ts'
import type { Edge, EdgeTypes, Node, NodeTypes } from '../types.ts'

const paneWaiter = buildWaiter('@spline-ts/ember:pane-size')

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
    /** Called with the changes of the nodes: in WI-4, the sizes that the node layer measured. */
    onNodesChange?: (changes: NodeChange<NodeType>[]) => void
  }
}

/**
 * A flow: the nodes and the edges of `@nodes` and `@edges`, in a pane with a viewport. In this
 * version the flow is read-only: the pane controller (pan, zoom and the engaged nodes) is WI-5.
 *
 * Only the nodes and the edges that meet the view of the pane render (the culler of FlowState).
 * The first render has no nodes: a ResizeObserver gives the size of the pane before the first
 * paint, and the nodes in the view render then.
 */
export default class Flow<
  NodeType extends NodeBase = Node,
  EdgeType extends EdgeBase = Edge,
> extends Component<FlowSignature<NodeType, EdgeType>> {
  /** The state of the flow. The node and edge layers read it. */
  readonly state: FlowState<NodeType, EdgeType>

  #nodes: readonly NodeType[] | undefined
  #edges: readonly EdgeType[] | undefined

  constructor(owner: Owner, args: FlowSignature<NodeType, EdgeType>['Args']) {
    super(owner, args)
    const options: FlowStateOptions<NodeType> = {}
    if (args.defaultViewport) options.viewport = args.defaultViewport
    if (args.nodeOrigin) options.nodeOrigin = args.nodeOrigin
    if (args.nodeExtent) options.nodeExtent = args.nodeExtent
    if (args.elevateNodesOnSelect !== undefined)
      options.elevateNodesOnSelect = args.elevateNodesOnSelect
    this.state = new FlowState<NodeType, EdgeType>(options)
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
    return this.state.nodesInitialized ? 'ready' : 'measuring'
  }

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

  get viewportStyle(): SafeString {
    const { x, y, zoom } = this.state.viewport
    return htmlSafe(`transform:translate(${x}px,${y}px) scale(${zoom})`)
  }

  <template>
    {{this.sync @nodes @edges}}
    <div class='spline' data-state={{this.status}} data-test-spline-flow ...attributes>
      <div class='spline-pane' {{this.observePane}}>
        <div class='spline-viewport' style={{this.viewportStyle}} data-test-spline-viewport>
          <EdgeLayer @flow={{this.state}} @edgeTypes={{@edgeTypes}} />
          <NodeLayer
            @flow={{this.state}}
            @nodeTypes={{@nodeTypes}}
            @onNodesChange={{@onNodesChange}}
          />
        </div>
      </div>
    </div>
  </template>
}
