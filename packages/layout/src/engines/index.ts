// Each adapter is its own chunk: `layout()` imports only the adapter of the engine it uses.
import type { Peer } from '../peer'
import type { LayoutEdge, LayoutEngine, LayoutNode, LayoutOptions, LayoutResult } from '../types'

export type EngineRun = (
  nodes: readonly LayoutNode[],
  edges: readonly LayoutEdge[],
  options: LayoutOptions,
  peer?: Peer<never>,
) => Promise<LayoutResult>

export const ENGINES: Record<LayoutEngine, EngineRun> = {
  elk: async (...args) => (await import('./elk')).layoutElk(...args),
  dag: async (...args) => (await import('./dag')).layoutDag(...args),
  tree: async (...args) => (await import('./tree')).layoutTree(...args),
  force: async (...args) => (await import('./force')).layoutForce(...args),
}
