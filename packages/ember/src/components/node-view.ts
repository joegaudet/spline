import { htmlSafe, type SafeString } from '@ember/template'
import type { NodeBase, Position } from '@spline-ts/core'
import DefaultNode from './nodes/default-node.gts'
import InputNode from './nodes/input-node.gts'
import OutputNode from './nodes/output-node.gts'
import type { FlowState } from '../flow-state.ts'
import type { NodeComponent, NodeTypes } from '../types.ts'

/** The built-in node types. An app type of the same name replaces one. */
export const BUILT_IN_NODES: Record<string, NodeComponent> = {
  default: DefaultNode,
  input: InputNode,
  output: OutputNode,
}

/**
 * The measured size of a node, for `@width` and `@height`. The getters read the size tag of the
 * node, and Glimmer reads them only when the node component uses `@width` or `@height`. So a
 * measure does not render the other nodes again. A plain object with getters, and not a helper:
 * Glimmer makes an argument proxy for each call of a function helper.
 */
class NodeSize<NodeType extends NodeBase> {
  readonly #flow: FlowState<NodeType>
  readonly #id: string

  constructor(flow: FlowState<NodeType>, id: string) {
    this.#flow = flow
    this.#id = id
  }

  get width(): number | undefined {
    return this.#flow.nodeSize(this.#id)?.width
  }

  get height(): number | undefined {
    return this.#flow.nodeSize(this.#id)?.height
  }
}

/**
 * The engaged flag of a node, for its class and `@engaged`. As `NodeSize`, a getter: it reads the
 * engaged tag of the node, so a hover renders only the class and the interactive parts again.
 */
class NodeStatus<NodeType extends NodeBase> {
  readonly #flow: FlowState<NodeType>
  readonly #id: string

  constructor(flow: FlowState<NodeType>, id: string) {
    this.#flow = flow
    this.#id = id
  }

  get engaged(): boolean {
    return this.#flow.isEngaged(this.#id)
  }
}

/** What the node layer renders for a node: the element and the node component. */
export interface NodeView<NodeType extends NodeBase> {
  node: NodeType
  type: string
  selected: boolean
  className: string
  style: SafeString
  Component: NodeComponent<NodeType>
  sourcePosition?: Position
  targetPosition?: Position
  size: NodeSize<NodeType>
  status: NodeStatus<NodeType>
}

/** A size in pixels for the style of a node, or nothing. */
const px = (name: string, value: number | undefined) =>
  value === undefined ? '' : `;${name}:${value}px`

/**
 * The view of the node `id`, for the node layer. A helper: it reads only the tag of its node
 * (DEC-8), so Glimmer runs it again only when the node changes. It does not read the measured
 * size (see `NodeSize`).
 */
export function nodeView<NodeType extends NodeBase>(
  flow: FlowState<NodeType>,
  id: string,
  nodeTypes: NodeTypes<NodeType> | undefined,
): NodeView<NodeType> | null {
  const internal = flow.node(id)
  if (!internal) return null
  const node = internal.internals.userNode
  const type = node.type ?? 'default'
  const selected = node.selected ?? false
  const { x, y } = internal.internals.positionAbsolute
  const custom = 'class' in node && typeof node.class === 'string' ? ` ${node.class}` : ''
  return {
    node,
    type,
    selected,
    className: `spline-node spline-nopan spline-node-${type}${selected ? ' selected' : ''}${custom}`,
    style: htmlSafe(
      `transform:translate(${x}px,${y}px);z-index:${internal.internals.z}` +
        px('width', node.width ?? node.initialWidth) +
        px('height', node.height ?? node.initialHeight),
    ),
    Component: nodeTypes?.[type] ?? BUILT_IN_NODES[type] ?? DefaultNode,
    sourcePosition: node.sourcePosition,
    targetPosition: node.targetPosition,
    size: new NodeSize(flow, id),
    status: new NodeStatus(flow, id),
  }
}
