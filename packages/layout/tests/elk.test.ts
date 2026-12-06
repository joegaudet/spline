// ELK: the worker protocol, the routes of the edges and the sub-flows.
import { describe, expect, it } from 'vitest'
import { layout, nodeSize } from '@spline-ts/layout'
import { elk } from '@spline-ts/layout/elk'
import { createElkClient, type ElkWorkerLike } from '../src/elk-protocol'
import { chain, diamond, overlaps } from './graphs'

/** The in-thread worker of elkjs: the same message handler as the real worker. */
async function fakeElkWorker(): Promise<ElkWorkerLike> {
  const elk = (await import('elkjs/lib/elk-worker.min.js')) as {
    Worker?: new () => ElkWorkerLike
    default: { Worker: new () => ElkWorkerLike }
  }
  const FakeWorker = elk.Worker ?? elk.default.Worker
  return new FakeWorker()
}

const GRAPH = {
  id: 'root',
  layoutOptions: { 'elk.algorithm': 'layered', 'elk.direction': 'DOWN' },
  children: [
    { id: 'a', width: 100, height: 40 },
    { id: 'b', width: 100, height: 40 },
  ],
  edges: [{ id: 'a-b', sources: ['a'], targets: ['b'] }],
}

describe('the ELK worker protocol', () => {
  it('sends a layout message and resolves with the graph of the answer', async () => {
    const client = createElkClient(await fakeElkWorker())
    const graph = await client.layout(structuredClone(GRAPH))
    const [a, b] = graph.children ?? []
    expect(a?.x).toBeTypeOf('number')
    expect(b?.y).toBeGreaterThan(a?.y ?? Infinity)
    client.dispose()
  })

  it('matches each answer to its request', async () => {
    const client = createElkClient(await fakeElkWorker())
    const right = structuredClone(GRAPH)
    right.layoutOptions['elk.direction'] = 'RIGHT'
    const [down, across] = await Promise.all([
      client.layout(structuredClone(GRAPH)),
      client.layout(right),
    ])
    expect(down.children?.[1]?.y).toBeGreaterThan(0)
    expect(across.children?.[1]?.x).toBeGreaterThan(0)
    expect(across.children?.[1]?.y).toBe(across.children?.[0]?.y)
  })

  it('rejects with the error of the worker', async () => {
    const client = createElkClient(await fakeElkWorker())
    const bad = {
      id: 'root',
      children: [{ id: 'a' }],
      edges: [{ id: 'e', sources: ['a'], targets: ['nowhere'] }],
    }
    await expect(client.layout(bad)).rejects.toThrow(/ELK/)
  })

  it('terminates the worker and rejects when the signal aborts', async () => {
    let terminated = 0
    const silent: ElkWorkerLike = {
      onmessage: null,
      postMessage: () => undefined,
      terminate: () => {
        terminated++
      },
    }
    const client = createElkClient(silent)
    const controller = new AbortController()
    const pending = client.layout(structuredClone(GRAPH), controller.signal)
    controller.abort()
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
    expect(terminated).toBe(1)
    expect(client.disposed).toBe(true)
  })
})

describe('layout() with elk', () => {
  it('gives the route of each edge, from the border of the source to the target', async () => {
    const { nodes, edges } = chain()
    const result = await layout(nodes, edges, { engine: elk, worker: false })
    const route = result.edges.get('a-b')
    expect(route?.length).toBeGreaterThanOrEqual(2)
    const a = result.positions.get('a')!
    const b = result.positions.get('b')!
    expect(route![0]!.y).toBeCloseTo(a.y + 40)
    expect(route!.at(-1)!.y).toBeCloseTo(b.y)
  })

  it('lays out the children of a group inside it, relative to it', async () => {
    const nodes = [
      { id: 'group', width: 50, height: 50 },
      { id: 'a', parentId: 'group', width: 100, height: 40 },
      { id: 'b', parentId: 'group', width: 100, height: 40 },
      { id: 'c', width: 100, height: 40 },
    ]
    const edges = [
      { id: 'a-b', source: 'a', target: 'b' },
      { id: 'b-c', source: 'b', target: 'c' },
    ]
    const result = await layout(nodes, edges, { engine: elk })
    const size = result.sizes.get('group')
    expect(size).toBeDefined()
    for (const id of ['a', 'b']) {
      const position = result.positions.get(id)!
      expect(position.x).toBeGreaterThanOrEqual(0)
      expect(position.y).toBeGreaterThanOrEqual(0)
      expect(position.x + 100).toBeLessThanOrEqual(size!.width)
      expect(position.y + 40).toBeLessThanOrEqual(size!.height)
    }
    const top = nodes.filter(node => !node.parentId)
    expect(overlaps(top, result)).toEqual([])
    // The edge b -> c leaves the group: its route is in the coordinates of the flow.
    const group = result.positions.get('group')!
    const b = result.positions.get('b')!
    const route = result.edges.get('b-c')!
    expect(route[0]!.y).toBeCloseTo(group.y + b.y + nodeSize(nodes[2]!).height)
  })

  it('uses the ELK options of the app over its own', async () => {
    const { nodes, edges } = diamond()
    const result = await layout(nodes, edges, {
      engine: elk,
      elkOptions: { 'elk.direction': 'RIGHT' },
    })
    expect(result.positions.get('b')!.x).toBeGreaterThan(result.positions.get('a')!.x)
  })

  it('uses the worker of the factory', async () => {
    const { nodes, edges } = chain()
    let made = 0
    const worker = async () => {
      made++
      return fakeElkWorker()
    }
    const { layoutElk } = await import('../src/engines/elk')
    const result = await layoutElk(nodes, edges, { engine: elk }, undefined, worker)
    expect(result.positions.size).toBe(3)
    expect(made).toBe(1)
  })
})
