import type { EdgeBase, NodeBase } from '@spline-ts/core'

/**
 * The data of a node that an importer returns. `label` is plain text: Spline renders it as
 * text, never as HTML. A format can add its own keys (for example `color` from JSON Canvas).
 */
export type ImportedNodeData = Record<string, unknown> & { label?: string }

/** The data of an edge that an importer returns. `label` is plain text. */
export type ImportedEdgeData = Record<string, unknown> & { label?: string }

/**
 * A node that an importer returns: a `NodeBase` of `@spline-ts/core` (the React Flow shape).
 *
 * When the file gives no position for the node, the position is `{ x: 0, y: 0 }` and
 * `unplaced` is `true`. Give these nodes to a layout (`@spline-ts/layout`) before you show
 * them. A child of a group node has `parentId`, and its position is relative to the group.
 */
export type ImportedNode = NodeBase<ImportedNodeData, string | undefined> & {
  /** `true` when the file gave no position for this node. */
  unplaced?: true
}

/** An edge that an importer returns: an `EdgeBase` of `@spline-ts/core`. */
export type ImportedEdge = EdgeBase<ImportedEdgeData, string | undefined>

/** The direction of a flow: top to bottom, bottom to top, left to right or right to left. */
export type Direction = 'TB' | 'BT' | 'LR' | 'RL'

/** What an importer returns. */
export interface ImportResult {
  /** The nodes. A group node comes before its children. */
  nodes: ImportedNode[]
  /** The edges. */
  edges: ImportedEdge[]
  /** The direction of the file, when it has one. A layout can use it. */
  direction?: Direction
  /** `true` when one node or more has `unplaced: true`. */
  needsLayout: boolean
}

/** The limits of an importer. The importer refuses an input above a limit. */
export interface ImportOptions {
  /** The largest input, in UTF-8 bytes. The default is 1 MB (1,048,576 bytes). */
  maxBytes?: number
  /** The largest count of nodes (group nodes included). The default is 10,000. */
  maxNodes?: number
}
