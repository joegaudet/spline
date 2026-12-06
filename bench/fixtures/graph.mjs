// The graphs of the bench scenarios. Both bench pages (Spline and React Flow 13) import this
// file, so each library draws the same nodes and edges. The graph is the same on each call:
// the random numbers come from a fixed seed.

/**
 * The scenarios, the same names on both pages. `nodes` is the size of the graph. A mount starts at
 * zoom 1, where about 60 nodes are in the view, or at `zoom`: `fit-1k` shows all its nodes, so
 * culling removes none and the scenario measures the render of each node.
 */
export const SCENARIOS = {
  'mount-1k': { nodes: 1_000, kind: 'mount' },
  'mount-5k': { nodes: 5_000, kind: 'mount' },
  'mount-10k': { nodes: 10_000, kind: 'mount' },
  'fit-1k': { nodes: 1_000, kind: 'mount', zoom: 0.13 },
  'pan-10k': { nodes: 10_000, kind: 'pan', frames: 60 },
  'zoom-10k': { nodes: 10_000, kind: 'zoom', frames: 60 },
  'drag-5k': { nodes: 5_000, kind: 'drag', frames: 60 },
}

/** The size of a node and the space of the grid, in flow units. */
export const NODE = { width: 150, height: 40, gapX: 60, gapY: 40 }

/** A small seeded random number generator (mulberry32). */
export function random(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * A graph of `count` nodes in a near-square grid, about 1.3 edges for each node. Each node
 * links to the node on its right, and sometimes to a node in the next row. Nodes have the shape
 * of both libraries: `{ id, position: { x, y }, data: { label } }`.
 */
export function makeGraph(count, seed = 7) {
  const next = random(seed)
  const columns = Math.ceil(Math.sqrt(count * 2))
  const nodes = []
  const edges = []
  for (let i = 0; i < count; i++) {
    const column = i % columns
    const row = Math.floor(i / columns)
    nodes.push({
      id: `n${i}`,
      position: { x: column * (NODE.width + NODE.gapX), y: row * (NODE.height + NODE.gapY) },
      data: { label: `Node ${i}` },
    })
    if (column > 0) edges.push({ id: `e${i - 1}-${i}`, source: `n${i - 1}`, target: `n${i}` })
    const below = i + columns + Math.floor(next() * 3) - 1
    if (row > 0 && next() < 0.3 && below < count) {
      edges.push({ id: `e${i}-${below}`, source: `n${i}`, target: `n${below}` })
    }
  }
  return { nodes, edges }
}

/** The viewport of a pan or zoom scenario at frame `frame` of `frames`. */
export function viewportAt(kind, frame, frames) {
  const t = frame / frames
  if (kind === 'pan') return { x: -t * 2_000, y: -t * 1_200, zoom: 1 }
  return { x: 0, y: 0, zoom: 1 - t * 0.7 }
}

/** The drag of a node, as client points: one point for each frame, from `start`. */
export function dragPath(start, frames) {
  return Array.from({ length: frames + 1 }, (_, frame) => ({
    x: start.x + frame * 4,
    y: start.y + frame * 2,
  }))
}
