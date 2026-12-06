import type { LayoutEdge, LayoutEngine, LayoutNode, LayoutOptions, LayoutResult } from '../types'

/** An engine from a function that lays out at once. An error of the function rejects the call. */
export function syncEngine(
  name: string,
  run: (
    nodes: readonly LayoutNode[],
    edges: readonly LayoutEdge[],
    options: LayoutOptions,
  ) => LayoutResult,
): LayoutEngine {
  return {
    name,
    layout: (nodes, edges, options) =>
      new Promise<LayoutResult>(resolve => resolve(run(nodes, edges, options))),
  }
}
