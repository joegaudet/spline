// The reactive state of a Flow. The NodeStore of @spline-ts/core holds the nodes. FlowState adds
// one raw Glimmer tag for each node id and each edge id (DEC-8, Lattice ADR 0001): a template
// that reads a node consumes the tag of that node, and a change dirties only the tags of the
// nodes that changed. So a node component renders again only when its own node changes.
//
// The node and edge ids are the ids that the culler keeps: the nodes and the edges that meet the
// view of the pane. FlowState culls again when the nodes, the edges, the viewport, the size of
// the pane or a measured size changes, and it dirties a list tag only when its list changed.
import { consumeTag, createTag, dirtyTag } from '@glimmer/validator'
import {
  NodeStore,
  ShapeCache,
  cullEdges,
  cullNodes,
  hasHandles,
  nodeHasDimensions,
  viewRect,
  type DimensionChange,
  type EdgeBase,
  type InternalNodeBase,
  type NodeBase,
  type NodeMeasurement,
  type NodeStoreOptions,
  type Viewport,
} from '@spline-ts/core'

type Tag = ReturnType<typeof createTag>

/** One Glimmer tag for each key. A read consumes the tag of its key; a change dirties it. */
class TagMap {
  #tags = new Map<string, Tag>()

  consume(key: string): void {
    let tag = this.#tags.get(key)
    if (!tag) this.#tags.set(key, (tag = createTag()))
    consumeTag(tag)
  }

  dirty(key: string): void {
    const tag = this.#tags.get(key)
    if (tag) dirtyTag(tag)
  }

  delete(key: string): void {
    this.dirty(key)
    this.#tags.delete(key)
  }
}

/** True when the two lists have the same items in the same order. */
const sameOrder = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id, i) => id === b[i])

export type FlowStateOptions<NodeType extends NodeBase = NodeBase> = Omit<
  NodeStoreOptions<NodeType>,
  'keepMeasured'
> & {
  /** The first viewport. The default is `{ x: 0, y: 0, zoom: 1 }`. */
  viewport?: Viewport
}

export class FlowState<NodeType extends NodeBase = NodeBase, EdgeType extends EdgeBase = EdgeBase> {
  /** The nodes. A node keeps its measured size when the app gives it again with no size. */
  readonly store: NodeStore<NodeType>

  #nodeTags = new TagMap()
  /** A measure dirties the size tag of a node, and its node tag only when it moved the node. */
  #sizeTags = new TagMap()
  #edgeTags = new TagMap()
  #nodeList = createTag()
  #edgeList = createTag()
  #viewportTag = createTag()
  #initializedTag = createTag()
  #hasNodesTag = createTag()
  #shapesTag = createTag()

  /** The ids that the culler keeps. */
  #nodeIds: readonly string[] = []
  #edgeIds: readonly string[] = []
  /** The edges that are not hidden, in order. */
  #shownEdges: EdgeType[] = []
  #edges = new Map<string, EdgeType>()
  #shapes = new ShapeCache()
  #viewport: Viewport
  /** The size of the pane in pixels. The culler keeps no node until it is known. */
  #pane: { width: number; height: number } | null = null
  #initialized = false
  #hasNodes = false

  constructor({ viewport, ...options }: FlowStateOptions<NodeType> = {}) {
    this.store = new NodeStore<NodeType>({ ...options, keepMeasured: true })
    this.#viewport = viewport ?? { x: 0, y: 0, zoom: 1 }
  }

  // --- Nodes -------------------------------------------------------------------------------

  /** Sets the node list. Only the tags of the changed nodes change. */
  setNodes(nodes: readonly NodeType[]): void {
    const updated = this.store.setNodes(nodes)
    for (const id of updated) {
      if (this.store.nodeLookup.has(id)) {
        this.#nodeTags.dirty(id)
        this.#sizeTags.dirty(id)
      } else {
        this.#nodeTags.delete(id)
        this.#sizeTags.delete(id)
      }
    }
    const hasNodes = this.store.nodeLookup.size > 0
    if (hasNodes !== this.#hasNodes) {
      this.#hasNodes = hasNodes
      dirtyTag(this.#hasNodesTag)
    }
    this.#cull()
  }

  /**
   * The ids of the nodes that meet the view, in order: the nodes to render. A reader runs again
   * when the list changes.
   */
  nodeIds(): readonly string[] {
    consumeTag(this.#nodeList)
    return this.#nodeIds
  }

  /**
   * The internal node of `id`. A reader runs again when the app changes this node, or when a
   * measure moves it. A measure that changes only the size and the handles does not run it again:
   * read them with `nodeSize` or `edgeNode`. So a node does not render again after its measure.
   */
  node(id: string): InternalNodeBase<NodeType> | undefined {
    this.#nodeTags.consume(id)
    return this.store.nodeLookup.get(id)
  }

  /** The measured size of the node `id`. A reader runs again when it changes. */
  nodeSize(id: string): { width?: number; height?: number } | undefined {
    this.#sizeTags.consume(id)
    return this.store.nodeLookup.get(id)?.measured
  }

  /**
   * The node of `id` for an edge. A node that is not measured (out of the view) has the size and
   * the handles of a measured node of its type, when there is one. A reader runs again when this
   * node changes, and when the shapes change.
   */
  edgeNode(id: string): InternalNodeBase<NodeType> | undefined {
    const node = this.node(id)
    this.#sizeTags.consume(id)
    if (!node || hasHandles(node)) return node
    consumeTag(this.#shapesTag)
    return this.#shapes.resolve(node)
  }

  /** True when the flow has nodes, in the view or out of it. */
  get hasNodes(): boolean {
    consumeTag(this.#hasNodesTag)
    return this.#hasNodes
  }

  /** True when the pane has a size, and each node in the view has a size. */
  get nodesInitialized(): boolean {
    consumeTag(this.#initializedTag)
    return this.#initialized
  }

  /**
   * Measures node elements. `scale` is the page pixels of one flow unit: the zoom, times the
   * scale of the page around the flow (a CSS transform). The node layer gives it; the default is
   * the zoom. Returns the dimension changes, for `onNodesChange`.
   */
  measure(entries: Iterable<NodeMeasurement>, scale?: number): DimensionChange[] {
    const { changes, updated, moved } = this.store.measure(entries, scale ?? this.#viewport.zoom)
    let learned = false
    for (const id of moved) this.#nodeTags.dirty(id)
    for (const id of updated) {
      this.#sizeTags.dirty(id)
      const node = this.store.nodeLookup.get(id)
      if (node && this.#shapes.learn(node)) learned = true
    }
    if (learned) dirtyTag(this.#shapesTag)
    this.#cull()
    return changes
  }

  /** Sets the size of the pane in pixels, and culls again. */
  setPaneSize(width: number, height: number): void {
    if (this.#pane && this.#pane.width === width && this.#pane.height === height) return
    this.#pane = { width, height }
    this.#cull()
  }

  /**
   * Culls the nodes and the edges, and dirties a list tag only when its list changed. A loop
   * over the nodes and one over the edges.
   */
  #cull(): void {
    const view = this.#pane && viewRect(this.#viewport, this.#pane.width, this.#pane.height)
    const lookup = this.store.nodeLookup
    const nodeIds = view ? cullNodes(lookup, view, this.#shapes) : []
    if (!sameOrder(nodeIds, this.#nodeIds)) {
      this.#nodeIds = nodeIds
      dirtyTag(this.#nodeList)
    }
    const edgeIds = view ? cullEdges(this.#shownEdges, lookup, view, this.#shapes) : []
    if (!sameOrder(edgeIds, this.#edgeIds)) {
      this.#edgeIds = edgeIds
      dirtyTag(this.#edgeList)
    }
    let initialized = view !== null && lookup.size > 0
    for (const id of nodeIds) {
      if (!initialized) break
      const node = lookup.get(id)
      initialized = node !== undefined && nodeHasDimensions(node)
    }
    if (initialized !== this.#initialized) {
      this.#initialized = initialized
      dirtyTag(this.#initializedTag)
    }
  }

  // --- Edges -------------------------------------------------------------------------------

  /** Sets the edge list. Only the tags of the changed edges change. */
  setEdges(edges: readonly EdgeType[]): void {
    const seen = new Set<string>()
    for (const edge of edges) {
      seen.add(edge.id)
      if (this.#edges.get(edge.id) === edge) continue
      this.#edges.set(edge.id, edge)
      this.#edgeTags.dirty(edge.id)
    }
    if (seen.size < this.#edges.size) {
      for (const id of this.#edges.keys()) {
        if (seen.has(id)) continue
        this.#edges.delete(id)
        this.#edgeTags.delete(id)
      }
    }
    this.#shownEdges = edges.filter(edge => !edge.hidden)
    this.#cull()
  }

  /**
   * The ids of the edges that meet the view, in order: the edges to render. A reader runs again
   * when the list changes.
   */
  edgeIds(): readonly string[] {
    consumeTag(this.#edgeList)
    return this.#edgeIds
  }

  /** The edge of `id`. A reader runs again when this edge changes. */
  edge(id: string): EdgeType | undefined {
    this.#edgeTags.consume(id)
    return this.#edges.get(id)
  }

  // --- Viewport ----------------------------------------------------------------------------

  /** The viewport: the pan (x, y) and the zoom. */
  get viewport(): Viewport {
    consumeTag(this.#viewportTag)
    return this.#viewport
  }

  setViewport(viewport: Viewport): void {
    const { x, y, zoom } = this.#viewport
    if (viewport.x === x && viewport.y === y && viewport.zoom === zoom) return
    this.#viewport = viewport
    dirtyTag(this.#viewportTag)
    this.#cull()
  }
}
