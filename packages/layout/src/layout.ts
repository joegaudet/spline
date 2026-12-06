import { resolveEngine } from './registry'
import type { LayoutEdge, LayoutNode, LayoutOptions, LayoutResult } from './types'

/**
 * Computes new positions for the nodes with the engine of the options: an engine object of a
 * subpath (`import { elk } from '@spline-ts/layout/elk'`), or the name of a registered engine.
 * This entry imports no engine, so a bundler adds only the engines that the app imports.
 *
 * @example
 * import { elk } from '@spline-ts/layout/elk'
 * const { positions, edges } = await layout(nodes, edges, { engine: elk, direction: 'RIGHT' })
 */
export async function layout(
  nodes: readonly LayoutNode[],
  edges: readonly LayoutEdge[],
  options: LayoutOptions,
): Promise<LayoutResult> {
  options.signal?.throwIfAborted()
  return resolveEngine(options.engine).layout(nodes, edges, options)
}
