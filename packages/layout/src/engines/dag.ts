// The d3-dag adapter (MIT): a Sugiyama layout of the top nodes.
import type * as D3Dag from 'd3-dag'
import type { GraphNode } from 'd3-dag'
import type { XYPosition } from '@spline-ts/core'
import { acyclic, emptyResult, frameSize, fromCenters, orient, resolve, topLevel } from '../graph'
import { loadPeer, type Peer } from '../peer'
import type { LayoutEdge, LayoutNode, LayoutOptions, LayoutResult } from '../types'

type DagModule = typeof D3Dag

const PACKAGE = 'd3-dag'
const importDag = (): Promise<DagModule> => import('d3-dag')

/** Above this count of nodes, the layout uses the fast operators, not the simplex ones. */
export const FAST_DAG_SIZE = 100

/** Lays out the top nodes with the Sugiyama layout of d3-dag. Each edge gets its points. */
export async function layoutDag(
  nodes: readonly LayoutNode[],
  edges: readonly LayoutEdge[],
  options: LayoutOptions,
  peer?: Peer<DagModule>,
): Promise<LayoutResult> {
  options.signal?.throwIfAborted()
  const d3 = await loadPeer(PACKAGE, peer?.importer ?? importDag, peer?.key)
  options.signal?.throwIfAborted()
  const flat = topLevel(nodes, edges)
  if (flat.nodes.length === 0) return emptyResult()
  const { direction, node, layer } = resolve(options)

  const graph = d3.graph<LayoutNode, LayoutEdge>()
  const handles = new Map(flat.nodes.map(each => [each.id, graph.node(each)]))
  for (const edge of acyclic(flat.nodes, flat.edges))
    graph.link(handles.get(edge.source)!, handles.get(edge.target)!, edge)

  const base = d3
    .sugiyama()
    .nodeSize((each: GraphNode<LayoutNode, LayoutEdge>) => {
      const { breadth, depth } = frameSize(each.data, direction)
      return [breadth, depth] as const
    })
    .gap([node, layer])
  const sugiyama =
    flat.nodes.length > FAST_DAG_SIZE
      ? base.layering(d3.layeringLongestPath()).coord(d3.coordGreedy())
      : base
  sugiyama(graph)

  const centers = new Map<string, XYPosition>()
  for (const each of graph.nodes()) centers.set(each.data.id, orient(each.x, each.y, direction))
  // A route only for an edge that keeps its ends: not for an edge to a child of a group.
  const original = new Map(edges.map(edge => [edge.id, edge]))
  const routes = new Map<string, XYPosition[]>()
  for (const link of graph.links()) {
    const edge = original.get(link.data.id)
    if (edge?.source !== link.data.source || edge.target !== link.data.target) continue
    routes.set(
      link.data.id,
      link.points.map(([u, v]) => orient(u, v, direction)),
    )
  }
  return fromCenters(flat.nodes, centers, routes)
}
