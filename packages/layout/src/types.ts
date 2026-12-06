import type { EdgeBase, NodeBase, XYPosition } from '@spline-ts/core'

/** The layout engines. Each one is an optional peer dependency. */
export type LayoutEngine = 'elk' | 'dag' | 'tree' | 'force'

/** The direction of the layers: from the sources to the targets. */
export type LayoutDirection = 'RIGHT' | 'LEFT' | 'DOWN' | 'UP'

/** The nodes that `layout()` reads. A node of `@spline-ts/core` (React Flow shape). */
export type LayoutNode = Pick<
  NodeBase,
  'id' | 'parentId' | 'width' | 'height' | 'initialWidth' | 'initialHeight' | 'measured'
>

/** The edges that `layout()` reads. An edge of `@spline-ts/core` (React Flow shape). */
export type LayoutEdge = Pick<EdgeBase, 'id' | 'source' | 'target'>

export interface LayoutSpacing {
  /** The gap between two nodes in the same layer. */
  node?: number
  /** The gap between two layers. */
  layer?: number
}

export interface LayoutOptions {
  engine: LayoutEngine
  /** The direction of the edges. Default: `'DOWN'`. */
  direction?: LayoutDirection
  spacing?: LayoutSpacing
  /** ELK options (`'elk.layered.spacing.edgeNodeBetweenLayers': '30'`). They replace ours. */
  elkOptions?: Record<string, string>
  /** Stops the layout. The promise rejects with the reason of the signal. */
  signal?: AbortSignal
  /**
   * ELK only. `true` (the default where `Worker` exists) runs ELK in a module worker. `false`
   * runs ELK on the main thread. A function makes the worker.
   */
  worker?: boolean | (() => Worker)
}

export interface LayoutResult {
  /** The new position of each node: the top-left corner, relative to the parent if it has one. */
  positions: Map<string, XYPosition>
  /** The route of each edge, from the source to the target. Empty for `tree` and `force`. */
  edges: Map<string, XYPosition[]>
  /** The new size of each group node that the engine made larger (ELK only). */
  sizes: Map<string, { width: number; height: number }>
}
