import {
  arrayAt,
  isRecord,
  optionalNumberAt,
  optionalStringAt,
  readJson,
  recordAt,
  shapeError,
  stringAt,
  type JsonRecord,
} from './json'
import { checkNodes, limitsOf, parentsFirst, result } from './shared'
import type { Direction, ImportOptions, ImportResult, ImportedEdge, ImportedNode } from './types'

/** A label of the ELK JSON format. */
export interface ElkLabel {
  text?: string
  id?: string
  x?: number
  y?: number
  width?: number
  height?: number
}

/** A port of the ELK JSON format. Spline uses a port as a handle. */
export interface ElkPort {
  id: string
  x?: number
  y?: number
  width?: number
  height?: number
  labels?: ElkLabel[]
  layoutOptions?: Record<string, string>
}

/** An extended edge of the ELK JSON format. `sources` and `targets` are node or port ids. */
export interface ElkEdge {
  id: string
  sources: string[]
  targets: string[]
  labels?: ElkLabel[]
  layoutOptions?: Record<string, string>
}

/**
 * A node of the ELK JSON format (https://eclipse.dev/elk/documentation/tooldevelopers/graphdatastructure/jsonformat.html).
 * The position of a child is relative to its parent.
 */
export interface ElkNode {
  id: string
  x?: number
  y?: number
  width?: number
  height?: number
  children?: ElkNode[]
  ports?: ElkPort[]
  edges?: ElkEdge[]
  labels?: ElkLabel[]
  layoutOptions?: Record<string, string>
}

/** The options of `exportElkJson`. */
export interface ElkExportOptions {
  /** The id of the root node. The default is `root`. */
  rootId?: string
  /** The layout options of the root node, for example `{ 'elk.direction': 'RIGHT' }`. */
  layoutOptions?: Record<string, string>
}

const DIRECTION_KEYS = ['elk.direction', 'org.eclipse.elk.direction', 'direction']

function directionOf(layoutOptions: unknown): Direction | undefined {
  if (!isRecord(layoutOptions)) return undefined
  for (const key of DIRECTION_KEYS) {
    switch (layoutOptions[key]) {
      case 'RIGHT':
        return 'LR'
      case 'LEFT':
        return 'RL'
      case 'DOWN':
        return 'TB'
      case 'UP':
        return 'BT'
      default:
        break
    }
  }
  return undefined
}

function labelOf(labels: unknown, path: string): string | undefined {
  const first = arrayAt(labels, path)[0]
  if (first === undefined) return undefined
  return optionalStringAt(recordAt(first, `${path}[0]`).text, `${path}[0].text`)
}

/** The ids of an edge end: `sources` (or `targets`), or the `source` of a primitive edge. */
function endsOf(edge: JsonRecord, many: string, one: string, path: string): string[] {
  if (edge[many] !== undefined) {
    return arrayAt(edge[many], `${path}.${many}`).map((value, index) =>
      stringAt(value, `${path}.${many}[${index}]`),
    )
  }
  if (edge[one] !== undefined) return [stringAt(edge[one], `${path}.${one}`)]
  return shapeError(`${path}.${many}`, 'an array of ids')
}

/** The handle of a port id: the part after `<node>:`, or the whole port id. */
function handleOf(portId: string, nodeId: string): string {
  const prefix = `${nodeId}:`
  return portId.startsWith(prefix) && portId.length > prefix.length
    ? portId.slice(prefix.length)
    : portId
}

/**
 * Imports an ELK JSON graph, as a JSON string or as an object. The root is the graph: its
 * children are the top nodes.
 *
 * - A node keeps `x`, `y`, `width` and `height`. A node with no `x` and no `y` is `unplaced`
 *   at `{ x: 0, y: 0 }`. The first label goes in `data.label` (the default is `''`). ELK has no
 *   node type, so the nodes have no `type`.
 * - A nested child gets `parentId`. Its position stays relative to its parent, as in ELK.
 * - The edges come from the `edges` of each node. A port id in `sources` or `targets` becomes
 *   the node of the port and a handle: the port `a:out` of node `a` is the handle `out`, and
 *   another port id is the handle as it is. An edge with more than one source or target becomes
 *   one edge for each pair, with the ids `<id>-0`, `<id>-1` and so on.
 * - `elk.direction` of the root gives the direction (`RIGHT` is `LR`, `DOWN` is `TB`).
 *
 * @throws {@link ParseError} for bad JSON (with its line and column) or a bad shape (with
 *   `path`).
 * @throws {@link ImportLimitError} when the text is above `maxBytes` or the nodes are above
 *   `maxNodes`.
 */
export function importElkJson(input: string | ElkNode, options?: ImportOptions): ImportResult {
  const { maxBytes, maxNodes } = limitsOf(options)
  const root = recordAt(readJson(input, maxBytes), 'the root')
  const nodes: ImportedNode[] = []
  const portOwner = new Map<string, string>()
  const rawEdges: { edge: JsonRecord; path: string }[] = []

  const readEdges = (owner: JsonRecord, path: string): void => {
    arrayAt(owner.edges, `${path}edges`).forEach((value, index) => {
      const edgePath = `${path}edges[${index}]`
      rawEdges.push({ edge: recordAt(value, edgePath), path: edgePath })
    })
  }

  const walk = (children: unknown, parentId: string | undefined, path: string): void => {
    arrayAt(children, path).forEach((value, index) => {
      const nodePath = `${path}[${index}]`
      const record = recordAt(value, nodePath)
      const id = stringAt(record.id, `${nodePath}.id`)
      const x = optionalNumberAt(record.x, `${nodePath}.x`)
      const y = optionalNumberAt(record.y, `${nodePath}.y`)
      const width = optionalNumberAt(record.width, `${nodePath}.width`)
      const height = optionalNumberAt(record.height, `${nodePath}.height`)
      const unplaced = x === undefined && y === undefined
      nodes.push({
        id,
        position: { x: x ?? 0, y: y ?? 0 },
        ...(width === undefined ? {} : { width }),
        ...(height === undefined ? {} : { height }),
        ...(parentId === undefined ? {} : { parentId }),
        ...(unplaced ? { unplaced: true as const } : {}),
        data: { label: labelOf(record.labels, `${nodePath}.labels`) ?? '' },
      })
      checkNodes(nodes.length, maxNodes)
      arrayAt(record.ports, `${nodePath}.ports`).forEach((port, portIndex) => {
        const portPath = `${nodePath}.ports[${portIndex}]`
        portOwner.set(stringAt(recordAt(port, portPath).id, `${portPath}.id`), id)
      })
      readEdges(record, `${nodePath}.`)
      walk(record.children, id, `${nodePath}.children`)
    })
  }
  readEdges(root, '')
  walk(root.children, undefined, 'children')

  const ids = new Set(nodes.map(node => node.id))
  /** The node and the handle of an edge end. A primitive edge names its port apart. */
  const endpoint = (id: string, port: string | undefined): { node: string; handle?: string } => {
    if (port !== undefined) return { node: id, handle: handleOf(port, id) }
    const owner = ids.has(id) ? undefined : portOwner.get(id)
    return owner === undefined ? { node: id } : { node: owner, handle: handleOf(id, owner) }
  }

  const edges: ImportedEdge[] = []
  for (const { edge, path } of rawEdges) {
    const id = stringAt(edge.id, `${path}.id`)
    const sources = endsOf(edge, 'sources', 'source', path)
    const targets = endsOf(edge, 'targets', 'target', path)
    const label = labelOf(edge.labels, `${path}.labels`)
    const sourcePort = optionalStringAt(edge.sourcePort, `${path}.sourcePort`)
    const targetPort = optionalStringAt(edge.targetPort, `${path}.targetPort`)
    const single = sources.length * targets.length === 1
    let count = 0
    for (const sourceId of sources) {
      for (const targetId of targets) {
        const source = endpoint(sourceId, sourcePort)
        const target = endpoint(targetId, targetPort)
        edges.push({
          id: single ? id : `${id}-${count}`,
          source: source.node,
          target: target.node,
          ...(source.handle === undefined ? {} : { sourceHandle: source.handle }),
          ...(target.handle === undefined ? {} : { targetHandle: target.handle }),
          ...(label === undefined ? {} : { data: { label } }),
        })
        count++
      }
    }
  }
  return result(nodes, edges, directionOf(root.layoutOptions))
}

/**
 * Exports nodes and edges as an ELK JSON graph. You can give it to elkjs (`elk.layout(graph)`)
 * or write it with `JSON.stringify`.
 *
 * - A child goes in the `children` of its parent, with its position relative to the parent.
 * - `width` and `height` (then `measured`) give the size. A node with no size has no size in
 *   the graph.
 * - `data.label` becomes the first label, when it is not empty.
 * - A handle becomes a port with the id `<node>:<handle>`.
 * - Each edge goes in the `edges` of the lowest common parent of its two nodes, as ELK expects.
 *
 * `importElkJson(exportElkJson(nodes, edges))` gives the same nodes, parents, edges, positions
 * and sizes.
 */
export function exportElkJson(
  nodes: readonly ImportedNode[],
  edges: readonly ImportedEdge[],
  options?: ElkExportOptions,
): ElkNode {
  const rootId = options?.rootId ?? 'root'
  const root: ElkNode = {
    id: rootId,
    ...(options?.layoutOptions ? { layoutOptions: { ...options.layoutOptions } } : {}),
    children: [],
  }
  const byId = new Map(nodes.map(node => [node.id, node]))
  const elk = new Map<string, ElkNode>()
  const parentOf = (id: string): string | undefined => {
    const parentId = byId.get(id)?.parentId
    return parentId !== undefined && byId.has(parentId) ? parentId : undefined
  }

  for (const node of parentsFirst(nodes)) {
    const width = node.width ?? node.measured?.width
    const height = node.height ?? node.measured?.height
    const label = node.data.label
    const out: ElkNode = {
      id: node.id,
      x: node.position.x,
      y: node.position.y,
      ...(width === undefined ? {} : { width }),
      ...(height === undefined ? {} : { height }),
      ...(typeof label === 'string' && label !== '' ? { labels: [{ text: label }] } : {}),
    }
    elk.set(node.id, out)
    const parentId = parentOf(node.id)
    const container = parentId === undefined ? root : elk.get(parentId)
    if (container) (container.children ??= []).push(out)
    else (root.children ??= []).push(out)
  }

  const portId = (nodeId: string, handle: string | null | undefined): string => {
    if (handle === undefined || handle === null) return nodeId
    const id = `${nodeId}:${handle}`
    const owner = elk.get(nodeId)
    if (owner && !owner.ports?.some(port => port.id === id)) (owner.ports ??= []).push({ id })
    return id
  }

  /** The parents of a node, from the nearest one up. */
  const ancestors = (id: string): string[] => {
    const out: string[] = []
    const seen = new Set<string>([id])
    for (let parent = parentOf(id); parent !== undefined; parent = parentOf(parent)) {
      if (seen.has(parent)) break
      seen.add(parent)
      out.push(parent)
    }
    return out
  }

  for (const edge of edges) {
    const sourceParents = new Set(ancestors(edge.source))
    const common = ancestors(edge.target).find(id => sourceParents.has(id))
    const container = (common === undefined ? undefined : elk.get(common)) ?? root
    const label = edge.data?.label
    ;(container.edges ??= []).push({
      id: edge.id,
      sources: [portId(edge.source, edge.sourceHandle)],
      targets: [portId(edge.target, edge.targetHandle)],
      ...(typeof label === 'string' ? { labels: [{ text: label }] } : {}),
    })
  }
  return root
}
