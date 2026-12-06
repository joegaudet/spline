import type { Edge } from '@spline-ts/ember'
import type { StepNode } from './kinds.ts'

// #region run-order
/**
 * The nodes in the order of a run: a node comes after each node that has an edge to it (a
 * topological sort). The nodes with no input edge start, in the order of `nodes`. A node in a
 * cycle does not run.
 */
export function runOrder(nodes: readonly StepNode[], edges: readonly Edge[]): StepNode[] {
  const waiting = new Map(nodes.map(node => [node.id, 0]))
  for (const edge of edges) {
    if (waiting.has(edge.source) && waiting.has(edge.target))
      waiting.set(edge.target, waiting.get(edge.target)! + 1)
  }
  const order: StepNode[] = []
  let ready = nodes.filter(node => waiting.get(node.id) === 0)
  while (ready.length > 0) {
    const [next, ...rest] = ready
    order.push(next!)
    ready = rest
    for (const edge of edges.filter(e => e.source === next!.id)) {
      const left = (waiting.get(edge.target) ?? 0) - 1
      waiting.set(edge.target, left)
      if (left === 0) ready = [...ready, nodes.find(node => node.id === edge.target)!]
    }
  }
  return order
}
// #endregion
