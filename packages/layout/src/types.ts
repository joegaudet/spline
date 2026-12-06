import type { EdgeBase, NodeBase, XYPosition } from '@spline-ts/core'

/** The names of the engines of the package. Each one has a subpath and an optional peer. */
export type LayoutEngineName = 'elk' | 'dag' | 'tree' | 'force'

/**
 * A layout engine. Each subpath exports one (`import { dag } from '@spline-ts/layout/dag'`).
 * An app can write its own engine, and give it a name with `registerEngine()`.
 */
export interface LayoutEngine {
  /** The name of the engine, as in `registerEngine()`. */
  readonly name: string
  layout(
    nodes: readonly LayoutNode[],
    edges: readonly LayoutEdge[],
    options: LayoutOptions,
  ): Promise<LayoutResult>
}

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
  /**
   * The engine object of a subpath, or the name of a registered engine. The import of a
   * subpath registers its engine (`import '@spline-ts/layout/dag'`, then `engine: 'dag'`).
   */
  engine: LayoutEngine | string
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
