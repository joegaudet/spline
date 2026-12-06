// Spline file (not ported). The NodeStore replaces upstream `adoptUserNodes` (WI-3).
//
// Upstream calls `adoptUserNodes` with the full node list for each change, and it clears and
// builds the node lookup and the parent lookup again. In a drag, that is one loop over all the
// nodes in each frame. The NodeStore keeps its two lookups. It finds the changed nodes by object
// identity, and it calculates again only those nodes and their descendants. `updateNodes` and
// `removeNodes` take only the changed nodes, so their cost does not grow with the flow.
//
// For the 'basic' and 'manual' z-index modes, the lookups are the same as those that
// `adoptUserNodes` makes (tests/store/node-store.test.ts). In the 'auto' mode, a root parent
// gets its number when it first has a child, and it keeps that number when it changes.
import type {
  CoordinateExtent,
  InternalNodeBase,
  NodeBase,
  NodeLookup,
  NodeOrigin,
  ParentLookup,
  ZIndexMode,
} from '../types'
import { infiniteExtent } from '../utils/constants'
import {
  ROOT_PARENT_Z_INCREMENT,
  SELECTED_NODE_Z,
  calculateChildXYZ,
  calculateZ,
  getPositionAbsolute,
  isManualZIndexMode,
  parseHandles,
} from '../utils/store'

/** The options of a NodeStore. They are the options of upstream `adoptUserNodes`. */
export type NodeStoreOptions<NodeType extends NodeBase = NodeBase> = {
  nodeOrigin?: NodeOrigin
  nodeExtent?: CoordinateExtent
  elevateNodesOnSelect?: boolean
  zIndexMode?: ZIndexMode
  /** Values for each node. A field of the node replaces the value. */
  defaults?: Partial<NodeType>
}

export class NodeStore<NodeType extends NodeBase = NodeBase> {
  /** The internal node of each node id, in the order of the node list. */
  readonly nodeLookup: NodeLookup<InternalNodeBase<NodeType>> = new Map()
  /** The children of each parent id. Each value is the object in `nodeLookup`. */
  readonly parentLookup: ParentLookup<InternalNodeBase<NodeType>> = new Map()

  readonly #nodeOrigin: NodeOrigin
  readonly #nodeExtent: CoordinateExtent
  readonly #zIndexMode: ZIndexMode
  readonly #selectedNodeZ: number
  readonly #defaults: Partial<NodeType>
  /** The visible nodes that have no measured width or height. */
  #unmeasured = 0
  #selected = 0
  /** The last number that a root parent got in the 'auto' z-index mode. */
  #rootParents = 0

  constructor(options: NodeStoreOptions<NodeType> = {}) {
    this.#nodeOrigin = options.nodeOrigin ?? [0, 0]
    this.#nodeExtent = options.nodeExtent ?? infiniteExtent
    this.#zIndexMode = options.zIndexMode ?? 'basic'
    this.#defaults = options.defaults ?? {}
    const elevate = options.elevateNodesOnSelect ?? true
    this.#selectedNodeZ = elevate && !isManualZIndexMode(this.#zIndexMode) ? SELECTED_NODE_Z : 0
  }

  /** True when there are nodes, and each visible node has a measured width and height. */
  get nodesInitialized(): boolean {
    return this.nodeLookup.size > 0 && this.#unmeasured === 0
  }

  /** True when a node is selected. */
  get hasSelectedNodes(): boolean {
    return this.#selected > 0
  }

  /**
   * Sets the full node list. A node object that the store has already is not calculated again.
   * Returns the ids of the internal nodes that changed or that the store removed.
   */
  setNodes(nodes: readonly NodeType[]): Set<string> {
    const changed: NodeType[] = []
    const seen = new Set<string>()
    let kept = 0
    for (const userNode of nodes) {
      if (seen.has(userNode.id)) continue
      seen.add(userNode.id)
      const internal = this.nodeLookup.get(userNode.id)
      if (internal) kept++
      if (internal?.internals.userNode !== userNode) changed.push(userNode)
    }
    const removed: string[] = []
    if (kept < this.nodeLookup.size) {
      for (const id of this.nodeLookup.keys()) if (!seen.has(id)) removed.push(id)
    }
    const updated = this.#apply(changed, removed)
    this.#sort(nodes)
    return updated
  }

  /**
   * Adds or replaces the given nodes. The other nodes do not change. A new node goes to the end
   * of the order. Returns the ids of the internal nodes that changed.
   */
  updateNodes(nodes: readonly NodeType[]): Set<string> {
    return this.#apply(
      nodes.filter(node => this.nodeLookup.get(node.id)?.internals.userNode !== node),
      [],
    )
  }

  /** Removes the nodes with the given ids. Returns the ids of the internal nodes that changed. */
  removeNodes(ids: Iterable<string>): Set<string> {
    return this.#apply([], [...ids])
  }

  #apply(changed: readonly NodeType[], removed: readonly string[]): Set<string> {
    const updated = new Set<string>()
    // The parents that got or lost a child. Their `isParent` flag can change.
    const relinked = new Set<string>()

    for (const id of removed) {
      const old = this.nodeLookup.get(id)
      if (!old) continue
      this.#count(old, -1)
      this.nodeLookup.delete(id)
      updated.add(id)
      if (old.parentId) {
        this.#unlink(old.parentId, id)
        relinked.add(old.parentId)
      }
    }

    const dirty = new Set<string>()
    for (const userNode of changed) {
      const old = this.nodeLookup.get(userNode.id)
      const internal = this.#create(userNode, old)
      if (old?.parentId && old.parentId !== internal.parentId) {
        this.#unlink(old.parentId, internal.id)
        relinked.add(old.parentId)
      }
      if (internal.parentId) {
        this.#link(internal.parentId, internal)
        relinked.add(internal.parentId)
      }
      this.#put(internal, updated)
      dirty.add(internal.id)
    }

    // Calculate each dirty node and its descendants again, each parent before its children.
    // A dirty node under a dirty ancestor waits for that ancestor, in the order of the list.
    const placed = new Set<string>()
    for (const userNode of changed) {
      if (!placed.has(userNode.id) && !this.#hasDirtyAncestor(userNode.id, dirty, placed))
        this.#place(userNode.id, updated, placed)
    }

    for (const id of relinked) {
      const parent = this.nodeLookup.get(id)
      if (!parent) continue
      const isParent = (this.parentLookup.get(id)?.size ?? 0) > 0
      if (parent.internals.isParent !== isParent)
        this.#put({ ...parent, internals: { ...parent.internals, isParent } }, updated)
    }
    return updated
  }

  /** A new internal node, as upstream `adoptUserNodes` makes it. */
  #create(userNode: NodeType, old: InternalNodeBase<NodeType> | undefined) {
    const internal: InternalNodeBase<NodeType> = {
      ...this.#defaults,
      ...userNode,
      measured: {
        width: userNode.measured?.width,
        height: userNode.measured?.height,
      },
      internals: {
        positionAbsolute: getPositionAbsolute(userNode, this.#nodeOrigin, this.#nodeExtent),
        handleBounds: parseHandles(userNode, old),
        z: calculateZ(userNode, this.#selectedNodeZ, this.#zIndexMode),
        userNode,
        isParent: (this.parentLookup.get(userNode.id)?.size ?? 0) > 0,
      },
    }
    // A root parent keeps its number in the 'auto' mode.
    const index = old?.internals.rootParentIndex
    if (this.#zIndexMode === 'auto' && index !== undefined && !internal.parentId) {
      internal.internals.rootParentIndex = index
      internal.internals.z += index * ROOT_PARENT_Z_INCREMENT
    }
    return internal
  }

  #hasDirtyAncestor(id: string, dirty: Set<string>, placed: Set<string>): boolean {
    // The step limit stops the walk in a parent cycle, which is not a valid flow.
    let steps = this.nodeLookup.size
    for (let parentId = this.nodeLookup.get(id)?.parentId; parentId && steps-- > 0;) {
      if (dirty.has(parentId) && !placed.has(parentId)) return true
      parentId = this.nodeLookup.get(parentId)?.parentId
    }
    return false
  }

  /** Calculates the node and its descendants again, parents first. */
  #place(id: string, updated: Set<string>, placed: Set<string>) {
    const stack = [id]
    while (stack.length > 0) {
      const next = stack.pop()!
      if (placed.has(next)) continue
      placed.add(next)
      const node = this.nodeLookup.get(next)
      if (node?.parentId) this.#placeChild(node, node.parentId, updated)
      const children = this.parentLookup.get(next)
      if (children) stack.push(...[...children.keys()].reverse())
    }
  }

  /** The absolute position and the z of a child, from its parent. */
  #placeChild(child: InternalNodeBase<NodeType>, parentId: string, updated: Set<string>) {
    let parent = this.nodeLookup.get(parentId)
    if (!parent) {
      console.warn(`Parent node ${parentId} not found.`)
      return
    }
    if (
      this.#zIndexMode === 'auto' &&
      !parent.parentId &&
      parent.internals.rootParentIndex === undefined
    ) {
      const index = ++this.#rootParents
      parent = {
        ...parent,
        internals: {
          ...parent.internals,
          rootParentIndex: index,
          z: parent.internals.z + index * ROOT_PARENT_Z_INCREMENT,
        },
      }
      this.#put(parent, updated)
    }
    const { x, y, z } = calculateChildXYZ(
      child,
      parent,
      this.#nodeOrigin,
      this.#nodeExtent,
      this.#selectedNodeZ,
      this.#zIndexMode,
    )
    const { positionAbsolute } = child.internals
    const moved = x !== positionAbsolute.x || y !== positionAbsolute.y
    if (moved || z !== child.internals.z) {
      this.#put(
        {
          ...child,
          internals: {
            ...child.internals,
            positionAbsolute: moved ? { x, y } : positionAbsolute,
            z,
          },
        },
        updated,
      )
    }
  }

  /** Writes an internal node to both lookups. */
  #put(node: InternalNodeBase<NodeType>, updated: Set<string>) {
    const old = this.nodeLookup.get(node.id)
    if (old) this.#count(old, -1)
    this.#count(node, 1)
    this.nodeLookup.set(node.id, node)
    if (node.parentId) this.parentLookup.get(node.parentId)?.set(node.id, node)
    updated.add(node.id)
  }

  #link(parentId: string, child: InternalNodeBase<NodeType>) {
    const children = this.parentLookup.get(parentId)
    if (children) children.set(child.id, child)
    else this.parentLookup.set(parentId, new Map([[child.id, child]]))
  }

  #unlink(parentId: string, childId: string) {
    const children = this.parentLookup.get(parentId)
    if (!children) return
    children.delete(childId)
    if (children.size === 0) this.parentLookup.delete(parentId)
  }

  #count(node: InternalNodeBase<NodeType>, sign: 1 | -1) {
    const { width, height } = node.measured
    if ((width === undefined || height === undefined) && !node.hidden) this.#unmeasured += sign
    if (node.internals.userNode.selected) this.#selected += sign
  }

  /** Puts the node lookup in the order of the list, when the order is not the same. */
  #sort(nodes: readonly NodeType[]) {
    let i = 0
    let sorted = true
    for (const id of this.nodeLookup.keys()) {
      if (nodes[i++]?.id !== id) {
        sorted = false
        break
      }
    }
    if (sorted) return
    const entries = nodes.map(node => [node.id, this.nodeLookup.get(node.id)!] as const)
    this.nodeLookup.clear()
    for (const [id, node] of entries) this.nodeLookup.set(id, node)
  }
}
