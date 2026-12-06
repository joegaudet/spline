/**
 * @spline-ts/layout: automatic layout (FR-8). Each engine is an optional peer, and the main
 * entry imports none of them: `layout()` loads the engine with `import()` (NFR-6).
 */
export { layout } from './layout'
export { DEFAULT_NODE_SIZE, DEFAULT_SPACING, nodeSize } from './size'
export { MissingPeerError } from './peer'
export type {
  LayoutDirection,
  LayoutEdge,
  LayoutEngine,
  LayoutNode,
  LayoutOptions,
  LayoutResult,
  LayoutSpacing,
} from './types'
