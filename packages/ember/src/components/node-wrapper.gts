import Component from '@glimmer/component'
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

export interface NodeWrapperSignature<NodeType extends NodeBase> {
  Args: {
    flow: FlowState<NodeType>
    id: string
    nodeTypes?: NodeTypes<NodeType>
  }
}

interface NodeView<NodeType extends NodeBase> {
  node: NodeType
  type: string
  selected: boolean
  className: string
  style: SafeString
  Component: NodeComponent<NodeType>
  sourcePosition?: Position
  targetPosition?: Position
}

/** A size in pixels for the style of a node, or nothing. */
const px = (name: string, value: number | undefined) =>
  value === undefined ? '' : `;${name}:${value}px`

/**
 * A static node (DEC-5): a plain element with no listener and no modifier. It reads only the
 * tag of its own node (DEC-8), so it renders again only when its node changes. The node layer
 * measures it before the first paint (a ResizeObserver), and the measure does not render it
 * again: `@width` and `@height` read the size tag, and only a node component that uses them
 * renders again.
 *
 * The template has no white space between its tags: Glimmer makes a text node for each, in each
 * node. At 5,000 nodes, the white space of the first templates gave 19 text nodes for each node.
 */
export default class NodeWrapper<NodeType extends NodeBase> extends Component<
  NodeWrapperSignature<NodeType>
> {
  get view(): NodeView<NodeType> | null {
    const internal = this.args.flow.node(this.args.id)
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
      className: `spline-node spline-node-${type}${selected ? ' selected' : ''}${custom}`,
      style: htmlSafe(
        `transform:translate(${x}px,${y}px);z-index:${internal.internals.z}` +
          px('width', node.width ?? node.initialWidth) +
          px('height', node.height ?? node.initialHeight),
      ),
      Component: this.args.nodeTypes?.[type] ?? BUILT_IN_NODES[type] ?? DefaultNode,
      sourcePosition: node.sourcePosition,
      targetPosition: node.targetPosition,
    }
  }

  /** The measured width. Glimmer reads it only when the node component uses `@width`. */
  get width(): number | undefined {
    return this.args.flow.nodeSize(this.args.id)?.width
  }

  get height(): number | undefined {
    return this.args.flow.nodeSize(this.args.id)?.height
  }

  <template>
    {{~#let this.view as |view|~}}
      {{~#if view~}}
        <div
          class={{view.className}}
          style={{view.style}}
          data-id={{@id}}
          data-test-spline-node
        ><view.Component
            @node={{view.node}}
            @id={{@id}}
            @data={{view.node.data}}
            @type={{view.type}}
            @selected={{view.selected}}
            @sourcePosition={{view.sourcePosition}}
            @targetPosition={{view.targetPosition}}
            @width={{this.width}}
            @height={{this.height}}
          /></div>
      {{~/if~}}
    {{~/let~}}
  </template>
}
