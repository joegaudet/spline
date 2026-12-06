import { ENGINES } from './engines'
import type { LayoutEdge, LayoutNode, LayoutOptions, LayoutResult } from './types'

/**
 * Computes new positions for the nodes. The engine loads on the first call, and the call throws
 * `MissingPeerError` when its optional peer is not installed. ELK runs in a module worker in the
 * browser.
 *
 * @example
 * const { positions, edges } = await layout(nodes, edges, { engine: 'elk', direction: 'RIGHT' })
 */
export async function layout(
  nodes: readonly LayoutNode[],
  edges: readonly LayoutEdge[],
  options: LayoutOptions,
): Promise<LayoutResult> {
  options.signal?.throwIfAborted()
  const run = Object.hasOwn(ENGINES, options.engine) ? ENGINES[options.engine] : undefined
  if (!run) throw new Error(`@spline-ts/layout: unknown layout engine "${options.engine}"`)
  return run(nodes, edges, options)
}
