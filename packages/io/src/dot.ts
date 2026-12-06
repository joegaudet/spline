import {
  DotSyntaxError,
  parse,
  type AttributeASTNode,
  type ClusterStatementASTNode,
  type CommentASTNode,
  type EdgeTargetASTNode,
  type NodeRefASTNode,
} from '@ts-graphviz/ast'
import { ParseError } from './errors'
import {
  checkBytes,
  checkNodes,
  edgeIds,
  limitsOf,
  parentsFirst,
  result,
  unplacedNode,
} from './shared'
import type { Direction, ImportOptions, ImportResult, ImportedEdge, ImportedNode } from './types'

/** Graphviz measures `width` and `height` in inches, and `pos` in points. */
const POINTS_PER_INCH = 72
/** The default size of a Graphviz node: 0.75 by 0.5 inches. */
const DEFAULT_WIDTH = 0.75 * POINTS_PER_INCH
const DEFAULT_HEIGHT = 0.5 * POINTS_PER_INCH

type Attributes = Record<string, string>

/** A node while the importer reads the graph. */
interface DotNode {
  node: ImportedNode
  attributes: Attributes
}

/** The node type for a Graphviz shape. The default shape of Graphviz is `ellipse`. */
function shapeType(shape: string | undefined): string {
  const name = shape?.toLowerCase() ?? 'ellipse'
  switch (name) {
    case 'ellipse':
    case 'oval':
      return 'ellipse'
    case 'box':
    case 'rect':
    case 'rectangle':
    case 'square':
      return 'rect'
    default:
      return name
  }
}

function directionOf(rankdir: string | undefined): Direction | undefined {
  switch (rankdir?.toUpperCase()) {
    case 'TB':
      return 'TB'
    case 'BT':
      return 'BT'
    case 'LR':
      return 'LR'
    case 'RL':
      return 'RL'
    default:
      return undefined
  }
}

function attributesOf(children: (AttributeASTNode | CommentASTNode)[]): Attributes {
  const out: Attributes = {}
  for (const child of children) {
    if (child.type === 'Attribute') out[child.key.value] = child.value.value
  }
  return out
}

/** A number from an attribute, or `undefined` when the value is not a finite number. */
function numberOf(value: string | undefined): number | undefined {
  if (value === undefined || value.trim() === '') return undefined
  const number = Number(value)
  return Number.isFinite(number) ? number : undefined
}

/** The `x,y` of a `pos` attribute (`"100,50"` or `"100,50!"`). */
function posOf(value: string | undefined): { x: number; y: number } | undefined {
  const match = value === undefined ? null : /^\s*([^,\s]+)\s*,\s*([^,\s!]+)\s*!?\s*$/.exec(value)
  if (!match) return undefined
  const x = numberOf(match[1])
  const y = numberOf(match[2])
  return x === undefined || y === undefined ? undefined : { x, y }
}

/** The line and the column of a parser error, when the error has them. */
function locationOf(error: Error): { line: number; column: number } {
  const cause: unknown = error.cause
  if (typeof cause === 'object' && cause !== null && 'location' in cause) {
    const location: unknown = cause.location
    if (typeof location === 'object' && location !== null && 'start' in location) {
      const start: unknown = location.start
      if (
        typeof start === 'object' &&
        start !== null &&
        'line' in start &&
        'column' in start &&
        typeof start.line === 'number' &&
        typeof start.column === 'number'
      ) {
        return { line: start.line, column: start.column }
      }
    }
  }
  const match = /line (\d+), column (\d+)/.exec(error.message)
  return match ? { line: Number(match[1]), column: Number(match[2]) } : { line: 1, column: 1 }
}

/**
 * Imports a Graphviz DOT text (`graph`, `digraph`, `strict`). The parser is `@ts-graphviz/ast`
 * (MIT). It reads the text and never runs code from it.
 *
 * - Node statements and edge statements (with chains `a -> b -> c` and groups `a -> { b c }`)
 *   make the nodes and the edges. A node that only an edge names is a node too.
 * - `label` goes in `data.label` (the default is the node id). `shape` gives the node type:
 *   `box`, `rect`, `rectangle` and `square` are `rect`, the default is `ellipse`, and the other
 *   shapes keep their name. `node [shape=box]` sets the default of its scope.
 * - `width` and `height` are in inches (72 pixels for each inch). `pos` is the centre of the
 *   node in points, with y up: the importer changes it to the top-left corner, with y down. A
 *   node with no `pos` is `unplaced` at `{ x: 0, y: 0 }`.
 * - A port (`a:out`) becomes the handle of the edge.
 * - A subgraph whose name starts with `cluster` becomes a `group` node, and its nodes get
 *   `parentId`. A node belongs to the first cluster that names it. Other subgraphs only scope
 *   the defaults.
 * - `rankdir` gives the direction (the default is `TB`).
 *
 * @throws {@link ParseError} for a syntax error, with its line and column.
 * @throws {@link ImportLimitError} when the text is above `maxBytes` or the nodes are above
 *   `maxNodes`.
 */
export function importDot(text: string, options?: ImportOptions): ImportResult {
  const { maxBytes, maxNodes } = limitsOf(options)
  checkBytes(text, maxBytes)
  let ast
  try {
    ast = parse(text, { maxInputSize: maxBytes })
  } catch (error) {
    if (error instanceof DotSyntaxError) {
      const { line, column } = locationOf(error)
      throw new ParseError(error.message, line, column, { cause: error })
    }
    throw error
  }
  const graph = ast.children.find(child => child.type === 'Graph')
  if (!graph) throw new ParseError('The DOT text has no graph.', 1, 1)

  const nodes = new Map<string, DotNode>()
  const order: ImportedNode[] = []
  const edges: ImportedEdge[] = []
  const nextId = edgeIds()
  let direction: Direction | undefined

  const ensure = (id: string, defaults: Attributes, parentId: string | undefined): DotNode => {
    const known = nodes.get(id)
    if (known) return known
    const entry: DotNode = {
      node: unplacedNode(id, undefined, id, parentId),
      attributes: { ...defaults },
    }
    nodes.set(id, entry)
    order.push(entry.node)
    checkNodes(order.length, maxNodes)
    return entry
  }

  const endpoints = (target: EdgeTargetASTNode): NodeRefASTNode[] =>
    target.type === 'NodeRef' ? [target] : target.children

  const walk = (
    statements: ClusterStatementASTNode[],
    inherited: Attributes,
    parentId: string | undefined,
    root: boolean,
    setLabel: (label: string) => void,
  ): void => {
    const defaults: Attributes = { ...inherited }
    const graphAttribute = (key: string, value: string): void => {
      if (key === 'label') setLabel(value)
      if (root && key === 'rankdir') direction = directionOf(value) ?? direction
    }
    for (const statement of statements) {
      switch (statement.type) {
        case 'Attribute':
          graphAttribute(statement.key.value, statement.value.value)
          break
        case 'AttributeList': {
          const attributes = attributesOf(statement.children)
          if (statement.kind === 'Node') Object.assign(defaults, attributes)
          if (statement.kind === 'Graph') {
            for (const [key, value] of Object.entries(attributes)) graphAttribute(key, value)
          }
          break
        }
        case 'Node': {
          const entry = ensure(statement.id.value, defaults, parentId)
          Object.assign(entry.attributes, attributesOf(statement.children))
          break
        }
        case 'Edge': {
          const attributes = attributesOf(statement.children)
          const groups = statement.targets.map(endpoints)
          for (const refs of groups) {
            for (const ref of refs) ensure(ref.id.value, defaults, parentId)
          }
          for (let index = 1; index < groups.length; index++) {
            for (const from of groups[index - 1] ?? []) {
              for (const to of groups[index] ?? []) {
                const sourceHandle = from.port?.value ?? from.compass?.value
                const targetHandle = to.port?.value ?? to.compass?.value
                edges.push({
                  id: nextId(from.id.value, to.id.value),
                  source: from.id.value,
                  target: to.id.value,
                  ...(sourceHandle === undefined ? {} : { sourceHandle }),
                  ...(targetHandle === undefined ? {} : { targetHandle }),
                  ...(attributes.label ? { data: { label: attributes.label } } : {}),
                })
              }
            }
          }
          break
        }
        case 'Subgraph': {
          const id = statement.id?.value
          if (id !== undefined && id.startsWith('cluster')) {
            const group = ensure(id, {}, parentId)
            group.node.type = 'group'
            walk(statement.children, defaults, id, false, label => {
              group.attributes.label = label
            })
          } else {
            walk(statement.children, defaults, parentId, false, () => undefined)
          }
          break
        }
        default:
          break
      }
    }
  }
  walk(graph.children, {}, undefined, true, () => undefined)

  for (const { node, attributes } of nodes.values()) {
    const label = attributes.label
    node.data.label = label === undefined || label === '\\N' ? node.id : label
    if (node.type !== 'group') node.type = shapeType(attributes.shape)
    const width = numberOf(attributes.width)
    const height = numberOf(attributes.height)
    if (width !== undefined) node.width = width * POINTS_PER_INCH
    if (height !== undefined) node.height = height * POINTS_PER_INCH
    const pos = posOf(attributes.pos)
    if (pos) {
      node.position = {
        x: pos.x - (node.width ?? DEFAULT_WIDTH) / 2,
        y: 0 - pos.y - (node.height ?? DEFAULT_HEIGHT) / 2,
      }
      delete node.unplaced
    }
  }
  return result(parentsFirst(order), edges, direction ?? 'TB')
}
