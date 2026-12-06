// The checks that each engine passes through `layout()` (FR-8).
import { describe, expect, it } from 'vitest'
import { layout, type LayoutDirection, type LayoutEngine } from '@spline-ts/layout'
import { elk } from '@spline-ts/layout/elk'
import { dag } from '@spline-ts/layout/dag'
import { tree } from '@spline-ts/layout/tree'
import { force } from '@spline-ts/layout/force'
import { center, chain, diamond, overlaps, randomDag } from './graphs'

/** The size of the random DAG for each engine: the FR-8 size for ELK, less for the others. */
const SIZES: Record<string, number> = { elk: 500, dag: 150, tree: 300, force: 60 }

describe.each<LayoutEngine>([elk, dag, tree, force])('layout() with $name', engine => {
  it('gives a position to each node', async () => {
    const { nodes, edges } = diamond()
    const result = await layout(nodes, edges, { engine })
    expect([...result.positions.keys()].sort()).toEqual(['a', 'b', 'c', 'd'])
    for (const position of result.positions.values()) {
      expect(Number.isFinite(position.x)).toBe(true)
      expect(Number.isFinite(position.y)).toBe(true)
    }
  })

  it(`puts no node on another in a random DAG of ${SIZES[engine.name]} nodes`, async () => {
    const { nodes, edges } = randomDag(SIZES[engine.name]!, 7)
    const result = await layout(nodes, edges, { engine })
    expect(result.positions.size).toBe(nodes.length)
    expect(overlaps(nodes, result)).toEqual([])
  }, 20_000)

  it('lays out down by default', async () => {
    const { nodes, edges } = chain()
    const result = await layout(nodes, edges, { engine })
    const [a, b, c] = nodes.map(node => center(result, node))
    expect(b!.y).toBeGreaterThan(a!.y)
    expect(c!.y).toBeGreaterThan(b!.y)
  })

  it.each<[LayoutDirection, 'x' | 'y', 1 | -1]>([
    ['RIGHT', 'x', 1],
    ['LEFT', 'x', -1],
    ['DOWN', 'y', 1],
    ['UP', 'y', -1],
  ])('direction %s puts each child after its parent', async (direction, axis, sign) => {
    const { nodes, edges } = chain()
    const result = await layout(nodes, edges, { engine, direction })
    const [a, b, c] = nodes.map(node => center(result, node))
    expect(sign * (b![axis] - a![axis])).toBeGreaterThan(0)
    expect(sign * (c![axis] - b![axis])).toBeGreaterThan(0)
  })

  it('gives the same result for the same input', async () => {
    const { nodes, edges } = randomDag(40, 3)
    const first = await layout(nodes, edges, { engine })
    const second = await layout(nodes, edges, { engine })
    expect([...second.positions]).toEqual([...first.positions])
  })

  it('ignores an edge to a node that is not in the list', async () => {
    const { nodes, edges } = chain()
    const result = await layout(nodes, [...edges, { id: 'x', source: 'a', target: 'nowhere' }], {
      engine,
    })
    expect(result.positions.size).toBe(3)
    expect(result.edges.has('x')).toBe(false)
  })

  it('gives empty maps for an empty graph', async () => {
    const result = await layout([], [], { engine })
    expect(result.positions.size).toBe(0)
    expect(result.edges.size).toBe(0)
  })

  it('rejects with the reason of an aborted signal', async () => {
    const { nodes, edges } = chain()
    const controller = new AbortController()
    controller.abort()
    await expect(layout(nodes, edges, { engine, signal: controller.signal })).rejects.toMatchObject(
      { name: 'AbortError' },
    )
  })
})

describe.each<LayoutEngine>([elk, dag, tree])('the spacing of $name', engine => {
  it('puts the layers further apart for a larger layer spacing', async () => {
    const { nodes, edges } = chain()
    const near = await layout(nodes, edges, { engine, spacing: { layer: 20 } })
    const far = await layout(nodes, edges, { engine, spacing: { layer: 200 } })
    const gap = (result: typeof near) => center(result, nodes[1]!).y - center(result, nodes[0]!).y
    expect(gap(far)).toBeGreaterThan(gap(near) + 100)
  })

  it('puts the nodes of a layer further apart for a larger node spacing', async () => {
    const { nodes, edges } = diamond()
    const near = await layout(nodes, edges, { engine, spacing: { node: 10 } })
    const far = await layout(nodes, edges, { engine, spacing: { node: 200 } })
    const gap = (result: typeof near) =>
      Math.abs(center(result, nodes[2]!).x - center(result, nodes[1]!).x)
    expect(gap(far)).toBeGreaterThan(gap(near) + 100)
  })
})

describe.each(['elk', 'dag', 'tree', 'force'])('layout() with the name %s', name => {
  it('uses the engine that the import of the subpath registered', async () => {
    const { nodes, edges } = chain()
    const result = await layout(nodes, edges, { engine: name })
    expect(result.positions.size).toBe(3)
  })
})
