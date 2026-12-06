/**
 * @spline-ts/layout: automatic layout (FR-8). Each engine is an optional peer with its own
 * subpath (`@spline-ts/layout/elk`, `/dag`, `/tree`, `/force`). The main entry imports no engine
 * and has no `import()`, because a bundler follows each `import()` (NFR-6).
 */
export { layout } from './layout'
export { registerEngine } from './registry'
export { DEFAULT_NODE_SIZE, DEFAULT_SPACING, nodeSize } from './size'
export { MissingPeerError } from './peer'
export type {
  LayoutDirection,
  LayoutEdge,
  LayoutEngine,
  LayoutEngineName,
  LayoutNode,
  LayoutOptions,
  LayoutResult,
  LayoutSpacing,
} from './types'
