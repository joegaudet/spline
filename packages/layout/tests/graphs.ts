// Graphs and checks that the layout tests share.
import { nodeSize, type LayoutEdge, type LayoutNode, type LayoutResult } from '@spline-ts/layout'

/** A seeded random number generator (mulberry32), so each run gets the same graph. */
export function random(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A random DAG: each node after the first has one to `fanIn` sources with a lower index. */
export function randomDag(
  count: number,
  seed = 1,
  fanIn = 2,
): { nodes: LayoutNode[]; edges: LayoutEdge[] } {
  const next = random(seed)
  const nodes: LayoutNode[] = []
  const edges: LayoutEdge[] = []
  for (let i = 0; i < count; i++) {
    const width = 80 + Math.floor(next() * 80)
    const height = 30 + Math.floor(next() * 30)
    nodes.push({ id: `n${i}`, measured: { width, height } })
    if (i === 0) continue
    const sources = new Set<number>()
    const wanted = 1 + Math.floor(next() * fanIn)
    for (let k = 0; k < wanted; k++) sources.add(Math.floor(next() * i))
    for (const source of sources)
      edges.push({ id: `n${source}-n${i}`, source: `n${source}`, target: `n${i}` })
  }
  return { nodes, edges }
}

/** a -> b, a -> c, b -> d, c -> d, all 100 x 40. */
export function diamond(): { nodes: LayoutNode[]; edges: LayoutEdge[] } {
  const nodes = ['a', 'b', 'c', 'd'].map(id => ({ id, width: 100, height: 40 }))
  const edges = [
    { id: 'a-b', source: 'a', target: 'b' },
    { id: 'a-c', source: 'a', target: 'c' },
    { id: 'b-d', source: 'b', target: 'd' },
    { id: 'c-d', source: 'c', target: 'd' },
  ]
  return { nodes, edges }
}

/** The pairs of nodes whose boxes overlap, as `a/b`. Boxes that only touch do not overlap. */
export function overlaps(nodes: LayoutNode[], result: LayoutResult): string[] {
  const boxes = nodes.map(node => {
    const position = result.positions.get(node.id)
    if (!position) throw new Error(`no position for ${node.id}`)
    const { width, height } = result.sizes.get(node.id) ?? nodeSize(node)
    return { id: node.id, x: position.x, y: position.y, width, height }
  })
  boxes.sort((a, b) => a.x - b.x)
  const found: string[] = []
  const epsilon = 1e-6
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i]!
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j]!
      if (b.x >= a.x + a.width - epsilon) break
      if (a.y < b.y + b.height - epsilon && b.y < a.y + a.height - epsilon)
        found.push(`${a.id}/${b.id}`)
    }
  }
  return found
}

/** The center of a node in the result. */
export function center(result: LayoutResult, node: LayoutNode): { x: number; y: number } {
  const position = result.positions.get(node.id)
  if (!position) throw new Error(`no position for ${node.id}`)
  const { width, height } = nodeSize(node)
  return { x: position.x + width / 2, y: position.y + height / 2 }
}

/** A chain a -> b -> c, all 100 x 40. */
export function chain(): { nodes: LayoutNode[]; edges: LayoutEdge[] } {
  return {
    nodes: ['a', 'b', 'c'].map(id => ({ id, width: 100, height: 40 })),
    edges: [
      { id: 'a-b', source: 'a', target: 'b' },
      { id: 'b-c', source: 'b', target: 'c' },
    ],
  }
}
