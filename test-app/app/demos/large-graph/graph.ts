// A large graph for the level of detail demo: clusters of services in a grid, with the edges in
// each cluster and a few edges between the clusters. The same seed gives the same graph.
import type { Edge, Node } from '@spline-ts/ember'

export interface ServiceData extends Record<string, unknown> {
  label: string
}

export function makeGraph(count: number, seed = 42): { nodes: Node<ServiceData>[]; edges: Edge[] } {
  let state = seed
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647
  const clusterSize = 100
  const clusters = Math.ceil(count / clusterSize)
  const columns = Math.ceil(Math.sqrt(clusters))
  const nodes: Node<ServiceData>[] = []
  const edges: Edge[] = []
  for (let i = 0; i < count; i++) {
    const cluster = Math.floor(i / clusterSize)
    const local = i % clusterSize
    const cx = (cluster % columns) * 2600
    const cy = Math.floor(cluster / columns) * 1400
    nodes.push({
      id: `s${i}`,
      position: {
        x: cx + (local % 10) * 230 + random() * 30,
        y: cy + Math.floor(local / 10) * 120 + random() * 20,
      },
      data: { label: `svc-${cluster}-${local}` },
      width: 160,
      height: 40,
    })
    if (local > 0) {
      const parent = i - 1 - Math.floor(random() * Math.min(local, 12))
      edges.push({ id: `e${i}`, source: `s${parent}`, target: `s${i}` })
    }
    if (local === 0 && cluster > 0) {
      edges.push({ id: `x${i}`, source: `s${(cluster - 1) * clusterSize + 5}`, target: `s${i}` })
    }
  }
  return { nodes, edges }
}
