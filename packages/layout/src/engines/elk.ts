// The ELK adapter: elkjs (EPL-2.0), an optional peer. ELK runs in a module worker where `Worker`
// exists, and on the main thread in Node or with `worker: false`.
import type { XYPosition } from '@spline-ts/core'
import { createElkClient, type ElkClient, type ElkGraph, type ElkWorkerLike } from '../elk-protocol'
import { emptyResult, knownEdges, resolve } from '../graph'
import { loadPeer, type Peer } from '../peer'
import { nodeSize } from '../size'
import type { LayoutEdge, LayoutEngine, LayoutNode, LayoutOptions, LayoutResult } from '../types'

const PACKAGE = 'elkjs'
const importElk = (): Promise<unknown> => import('elkjs/lib/elk-worker.min.js')

/** The in-thread worker class of elkjs, from the namespace of its CommonJS module. */
function fakeWorkerClass(namespace: unknown): new () => ElkWorkerLike {
  const candidates = [namespace, (namespace as { default?: unknown } | null)?.default]
  for (const candidate of candidates) {
    const Worker = (candidate as { Worker?: unknown } | null)?.Worker
    if (typeof Worker === 'function') return Worker as new () => ElkWorkerLike
  }
  throw new Error('elkjs/lib/elk-worker.min.js has no Worker export: is elkjs 0.11 or later?')
}

/** The module worker of the package. A bundler finds the file from this `new URL()`. */
const moduleWorker = (): Worker =>
  new Worker(new URL('./elk-worker.js', import.meta.url), { type: 'module' })

/** A browser `Worker` as the worker of the client. */
export function adaptWorker(worker: Worker): ElkWorkerLike {
  const like: ElkWorkerLike = {
    onmessage: null,
    onerror: null,
    postMessage: message => worker.postMessage(message),
    terminate: () => worker.terminate(),
  }
  worker.onmessage = event => like.onmessage?.(event)
  worker.onerror = event => like.onerror?.(event)
  return like
}

let shared: ElkClient | undefined

/** How to get an ELK client for the options: the client and whether to dispose it after. */
async function client(
  options: LayoutOptions,
  peer: Peer<unknown> | undefined,
  makeWorker: (() => ElkWorkerLike | Promise<ElkWorkerLike>) | undefined,
): Promise<{ client: ElkClient; own: boolean }> {
  if (makeWorker) return { client: createElkClient(await makeWorker()), own: true }
  const { worker } = options
  if (typeof worker === 'function')
    return { client: createElkClient(adaptWorker(worker())), own: true }
  if (worker ?? typeof Worker !== 'undefined') {
    if (!shared || shared.disposed) shared = createElkClient(adaptWorker(moduleWorker()))
    return { client: shared, own: false }
  }
  const namespace = await loadPeer(PACKAGE, peer?.importer ?? importElk, peer?.key)
  const FakeWorker = fakeWorkerClass(namespace)
  return { client: createElkClient(new FakeWorker()), own: true }
}

/** The ELK graph: the nodes nested by `parentId`, and each edge on the root. */
export function toElkGraph(
  nodes: readonly LayoutNode[],
  edges: readonly LayoutEdge[],
  options: LayoutOptions,
): ElkGraph {
  const { direction, node, layer } = resolve(options)
  const ids = new Set(nodes.map(each => each.id))
  const byParent = new Map<string | undefined, LayoutNode[]>()
  for (const each of nodes) {
    const parent = each.parentId !== undefined && ids.has(each.parentId) ? each.parentId : undefined
    const siblings = byParent.get(parent) ?? []
    siblings.push(each)
    byParent.set(parent, siblings)
  }
  const nested = byParent.size > 1
  const seen = new Set<string>()
  const build = (each: LayoutNode): ElkGraph => {
    seen.add(each.id)
    const children = (byParent.get(each.id) ?? []).filter(child => !seen.has(child.id))
    return {
      id: each.id,
      ...nodeSize(each),
      ...(children.length > 0 ? { children: children.map(build) } : {}),
    }
  }
  return {
    id: '__spline_root__',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': direction,
      'elk.spacing.nodeNode': String(node),
      'elk.layered.spacing.nodeNodeBetweenLayers': String(layer),
      'elk.json.edgeCoords': 'ROOT',
      'elk.json.shapeCoords': 'PARENT',
      ...(nested ? { 'elk.hierarchyHandling': 'INCLUDE_CHILDREN' } : {}),
      ...options.elkOptions,
    },
    children: (byParent.get(undefined) ?? []).map(build),
    edges: knownEdges(ids, edges).map(edge => ({
      id: edge.id,
      sources: [edge.source],
      targets: [edge.target],
    })),
  }
}

/** The positions, routes and group sizes of a laid-out ELK graph. */
export function fromElkGraph(graph: ElkGraph, nodes: readonly LayoutNode[]): LayoutResult {
  const result = emptyResult()
  const given = new Map(nodes.map(node => [node.id, nodeSize(node)]))
  const visit = (each: ElkGraph) => {
    for (const child of each.children ?? []) {
      result.positions.set(child.id, { x: child.x ?? 0, y: child.y ?? 0 })
      const size = given.get(child.id)
      const width = child.width ?? 0
      const height = child.height ?? 0
      if (child.children?.length && size && (width !== size.width || height !== size.height))
        result.sizes.set(child.id, { width, height })
      visit(child)
    }
    for (const edge of each.edges ?? []) {
      const points: XYPosition[] = []
      for (const section of edge.sections ?? [])
        points.push(section.startPoint, ...(section.bendPoints ?? []), section.endPoint)
      result.edges.set(
        edge.id,
        points.map(point => ({ x: point.x, y: point.y })),
      )
    }
  }
  visit(graph)
  return result
}

/**
 * Lays out with ELK layered. `peer` replaces the import of elkjs, and `makeWorker` the worker,
 * for the tests.
 */
export async function layoutElk(
  nodes: readonly LayoutNode[],
  edges: readonly LayoutEdge[],
  options: LayoutOptions,
  peer?: Peer<unknown>,
  makeWorker?: () => ElkWorkerLike | Promise<ElkWorkerLike>,
): Promise<LayoutResult> {
  options.signal?.throwIfAborted()
  const { client: elk, own } = await client(options, peer, makeWorker)
  try {
    const graph = await elk.layout(toElkGraph(nodes, edges, options), options.signal)
    return fromElkGraph(graph, nodes)
  } finally {
    if (own) elk.dispose()
  }
}

/** The ELK engine: ELK layered, in a module worker in the browser. */
export const elk: LayoutEngine = {
  name: 'elk',
  layout: (nodes, edges, options) => layoutElk(nodes, edges, options),
}
