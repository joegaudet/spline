import type { NodeBase, XYPosition } from '@spline-ts/core'

/** The default size of a node with no `width`, `height` or `measured` size. */
export const DEFAULT_NODE_WIDTH = 150
export const DEFAULT_NODE_HEIGHT = 40

/** The size of a node: `width` and `height`, then `measured`, then the default. */
export function sizeOf(node: NodeBase): { width: number; height: number } {
  return {
    width: node.width ?? node.measured?.width ?? DEFAULT_NODE_WIDTH,
    height: node.height ?? node.measured?.height ?? DEFAULT_NODE_HEIGHT,
  }
}

/**
 * The absolute position of each node: the position of a child adds the positions of its
 * parents. A parent that is not in the list, or a cycle of parents, stops the sum.
 */
export function absolutePositions(nodes: readonly NodeBase[]): Map<string, XYPosition> {
  const byId = new Map(nodes.map(node => [node.id, node]))
  const out = new Map<string, XYPosition>()
  const visit = (node: NodeBase, path: Set<string>): XYPosition => {
    const known = out.get(node.id)
    if (known) return known
    path.add(node.id)
    const parent = node.parentId === undefined ? undefined : byId.get(node.parentId)
    const base = parent && !path.has(parent.id) ? visit(parent, path) : { x: 0, y: 0 }
    const position = { x: base.x + node.position.x, y: base.y + node.position.y }
    out.set(node.id, position)
    return position
  }
  for (const node of nodes) visit(node, new Set())
  return out
}
