import type { ComponentLike } from '@glint/template'
import type { EdgeBase, NodeBase, Position } from '@spline-ts/core'

/** A node of a Flow. `class` goes on the node element, after the classes of Spline. */
export type Node<
  NodeData extends Record<string, unknown> = Record<string, unknown>,
  NodeType extends string | undefined = string | undefined,
> = NodeBase<NodeData, NodeType> & { class?: string }

/** An edge of a Flow. `class` goes on the edge element, after the classes of Spline. */
export type Edge<
  EdgeData extends Record<string, unknown> = Record<string, unknown>,
  EdgeType extends string | undefined = string | undefined,
> = EdgeBase<EdgeData, EdgeType> & { class?: string }

/** The arguments of a node component. */
export interface NodeProps<NodeType extends NodeBase = NodeBase> {
  /** The node, as the app gave it in `@nodes`. */
  node: NodeType
  id: string
  data: NodeType['data']
  /** The type of the node, `default` when the node has none. */
  type: string
  selected: boolean
  /**
   * True when the node is engaged: under the pointer, with focus, or selected. Mount the
   * interactive parts of the node (NodeResizer, NodeToolbar) only when it is true.
   */
  engaged: boolean
  /** The side of the source handle of the built-in nodes. */
  sourcePosition?: Position
  /** The side of the target handle of the built-in nodes. */
  targetPosition?: Position
  /** The size that the node layer measured, or undefined before the measure. */
  width?: number
  height?: number
}

/** The arguments of an edge component: the edge and the points of its two handles. */
export interface EdgeProps<EdgeType extends EdgeBase = EdgeBase> {
  /** The edge, as the app gave it in `@edges`. */
  edge: EdgeType
  id: string
  source: string
  target: string
  data: EdgeType['data']
  sourceX: number
  sourceY: number
  targetX: number
  targetY: number
  sourcePosition: Position
  targetPosition: Position
  selected: boolean
  animated: boolean
}

/** A component for a node type: a node component gets `NodeProps`. */
export type NodeComponent<NodeType extends NodeBase = NodeBase> = ComponentLike<{
  Args: NodeProps<NodeType>
}>

/** A component for an edge type: an edge component gets `EdgeProps`. */
export type EdgeComponent<EdgeType extends EdgeBase = EdgeBase> = ComponentLike<{
  Element: Element
  Args: EdgeProps<EdgeType>
}>

/** The node components of a Flow, by node type. */
export type NodeTypes<NodeType extends NodeBase = NodeBase> = Record<
  string,
  NodeComponent<NodeType>
>

/** The edge components of a Flow, by edge type. */
export type EdgeTypes<EdgeType extends EdgeBase = EdgeBase> = Record<
  string,
  EdgeComponent<EdgeType>
>
