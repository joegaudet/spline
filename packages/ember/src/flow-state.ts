// The reactive state of a Flow. The NodeStore of @spline-ts/core holds the nodes. FlowState adds
// one raw Glimmer tag for each node id and each edge id (DEC-8, Lattice ADR 0001): a template
// that reads a node consumes the tag of that node, and a change dirties only the tags of the
// nodes that changed. So a node component renders again only when its own node changes.
import { consumeTag, createTag, dirtyTag } from '@glimmer/validator'
import {
  NodeStore,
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
  #edgeTags = new TagMap()
  #nodeList = createTag()
  #edgeList = createTag()
  #viewportTag = createTag()
  #initializedTag = createTag()

  #nodeIds: readonly string[] = []
  #edges = new Map<string, EdgeType>()
  #edgeIds: readonly string[] = []
  #viewport: Viewport
  #initialized = false

  constructor({ viewport, ...options }: FlowStateOptions<NodeType> = {}) {
    this.store = new NodeStore<NodeType>({ ...options, keepMeasured: true })
    this.#viewport = viewport ?? { x: 0, y: 0, zoom: 1 }
  }

  // --- Nodes -------------------------------------------------------------------------------

  /** Sets the node list. Only the tags of the changed nodes change. */
  setNodes(nodes: readonly NodeType[]): void {
    const updated = this.store.setNodes(nodes)
    for (const id of updated) {
      if (this.store.nodeLookup.has(id)) this.#nodeTags.dirty(id)
      else this.#nodeTags.delete(id)
    }
    this.#syncNodeIds()
    this.#syncInitialized()
  }

  /** The ids of the visible nodes, in order. A reader runs again when the list changes. */
  nodeIds(): readonly string[] {
    consumeTag(this.#nodeList)
    return this.#nodeIds
  }

  /** The internal node of `id`. A reader runs again when this node changes. */
  node(id: string): InternalNodeBase<NodeType> | undefined {
    this.#nodeTags.consume(id)
    return this.store.nodeLookup.get(id)
  }

  /** True when there are nodes, and each visible node has a size. */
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
    const { changes, updated } = this.store.measure(entries, scale ?? this.#viewport.zoom)
    for (const id of updated) this.#nodeTags.dirty(id)
    this.#syncInitialized()
    return changes
  }

  /** Dirties the list tag when the visible ids or their order changed. One loop, as setNodes. */
  #syncNodeIds(): void {
    const ids: string[] = []
    for (const node of this.store.nodeLookup.values()) if (!node.hidden) ids.push(node.id)
    if (sameOrder(ids, this.#nodeIds)) return
    this.#nodeIds = ids
    dirtyTag(this.#nodeList)
  }

  #syncInitialized(): void {
    const initialized = this.store.nodesInitialized
    if (initialized === this.#initialized) return
    this.#initialized = initialized
    dirtyTag(this.#initializedTag)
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
    const ids = edges.filter(edge => !edge.hidden).map(edge => edge.id)
    if (sameOrder(ids, this.#edgeIds)) return
    this.#edgeIds = ids
    dirtyTag(this.#edgeList)
  }

  /** The ids of the visible edges, in order. A reader runs again when the list changes. */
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
  }
}
