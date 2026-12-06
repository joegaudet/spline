// The d3-hierarchy adapter (ISC): a tidy tree of the top nodes.
import type * as D3Hierarchy from 'd3-hierarchy'
import type { XYPosition } from '@spline-ts/core'
import { acyclic, emptyResult, frameSize, fromCenters, orient, resolve, topLevel } from '../graph'
import { loadPeer, type Peer } from '../peer'
import type { LayoutEdge, LayoutNode, LayoutOptions, LayoutResult } from '../types'

type HierarchyModule = typeof D3Hierarchy

const PACKAGE = 'd3-hierarchy'
const importHierarchy = (): Promise<HierarchyModule> => import('d3-hierarchy')

/** The id of the virtual root above the roots of the graph. */
const ROOT = '\u0000root'

interface Row {
  id: string
  parent: string | undefined
}

/**
 * Lays out the top nodes as a tidy tree. The parent of a node is the source of its first edge;
 * the other edges and the edges of a cycle do not count. The roots go under a virtual root.
 */
export async function layoutTree(
  nodes: readonly LayoutNode[],
  edges: readonly LayoutEdge[],
  options: LayoutOptions,
  peer?: Peer<HierarchyModule>,
): Promise<LayoutResult> {
  options.signal?.throwIfAborted()
  const d3 = await loadPeer(PACKAGE, peer?.importer ?? importHierarchy, peer?.key)
  options.signal?.throwIfAborted()
  const flat = topLevel(nodes, edges)
  if (flat.nodes.length === 0) return emptyResult()
  const { direction, node, layer } = resolve(options)

  const parents = new Map<string, string>()
  for (const edge of acyclic(flat.nodes, flat.edges))
    if (!parents.has(edge.target)) parents.set(edge.target, edge.source)
  const rows: Row[] = [
    { id: ROOT, parent: undefined },
    ...flat.nodes.map(each => ({ id: each.id, parent: parents.get(each.id) ?? ROOT })),
  ]
  const root = d3
    .stratify<Row>()
    .id(row => row.id)
    .parentId(row => row.parent)(rows)

  // Each node gets the slot of the largest node, so no two nodes overlap.
  let breadth = 0
  let depth = 0
  for (const each of flat.nodes) {
    const size = frameSize(each, direction)
    breadth = Math.max(breadth, size.breadth)
    depth = Math.max(depth, size.depth)
  }
  d3
    .tree<Row>()
    .nodeSize([breadth + node, depth + layer])
    .separation(() => 1)(root)

  const centers = new Map<string, XYPosition>()
  root.each(each => {
    if (each.data.id !== ROOT)
      centers.set(each.data.id, orient(each.x ?? 0, each.y ?? 0, direction))
  })
  return fromCenters(flat.nodes, centers)
}
