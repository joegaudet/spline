import Component from '@glimmer/component'
import {
  ConnectionMode,
  getEdgePosition,
  type EdgeBase,
  type EdgePosition,
  type NodeBase,
} from '@spline-ts/core'
import BezierEdge from './edges/bezier-edge.gts'
import SmoothStepEdge from './edges/smooth-step-edge.gts'
import StepEdge from './edges/step-edge.gts'
import StraightEdge from './edges/straight-edge.gts'
import type { FlowState } from '../flow-state.ts'
import type { EdgeComponent, EdgeTypes } from '../types.ts'

/** The built-in edge types. An app type of the same name replaces one. */
export const BUILT_IN_EDGES: Record<string, EdgeComponent> = {
  default: BezierEdge,
  straight: StraightEdge,
  step: StepEdge,
  smoothstep: SmoothStepEdge,
}

export interface EdgeWrapperSignature<NodeType extends NodeBase, EdgeType extends EdgeBase> {
  Args: {
    flow: FlowState<NodeType, EdgeType>
    id: string
    edgeTypes?: EdgeTypes<EdgeType>
  }
}

interface EdgeView<EdgeType extends EdgeBase> extends EdgePosition {
  edge: EdgeType
  className: string
  selected: boolean
  animated: boolean
  Component: EdgeComponent<EdgeType>
}

/**
 * An edge: a path between a source handle and a target handle. It reads the tags of the edge
 * and of its two nodes, so it renders again when one of them changes. A node out of the view has
 * the handles of a measured node of its type (`FlowState.edgeNode`). The edge renders nothing
 * until it has the handles of both nodes. As the node wrapper, the template has no
 * white space between its tags.
 */
export default class EdgeWrapper<
  NodeType extends NodeBase,
  EdgeType extends EdgeBase,
> extends Component<EdgeWrapperSignature<NodeType, EdgeType>> {
  get view(): EdgeView<EdgeType> | null {
    const { flow, id } = this.args
    const edge = flow.edge(id)
    if (!edge) return null
    const sourceNode = flow.edgeNode(edge.source)
    const targetNode = flow.edgeNode(edge.target)
    if (!sourceNode || !targetNode || sourceNode.hidden || targetNode.hidden) return null
    const position = getEdgePosition({
      id,
      sourceNode,
      targetNode,
      sourceHandle: edge.sourceHandle ?? null,
      targetHandle: edge.targetHandle ?? null,
      connectionMode: ConnectionMode.Strict,
    })
    if (!position) return null
    const type = edge.type ?? 'default'
    const selected = edge.selected ?? false
    const animated = edge.animated ?? false
    const custom = 'class' in edge && typeof edge.class === 'string' ? ` ${edge.class}` : ''
    return {
      ...position,
      edge,
      selected,
      animated,
      className:
        `spline-edge spline-edge-${type}` +
        (selected ? ' selected' : '') +
        (animated ? ' animated' : '') +
        custom,
      Component: this.args.edgeTypes?.[type] ?? BUILT_IN_EDGES[type] ?? BezierEdge,
    }
  }

  <template>
    {{~#let this.view as |view|~}}
      {{~#if view~}}
        <g
          class={{view.className}}
          data-id={{@id}}
          data-source={{view.edge.source}}
          data-target={{view.edge.target}}
          data-test-spline-edge
        ><view.Component
            @edge={{view.edge}}
            @id={{@id}}
            @source={{view.edge.source}}
            @target={{view.edge.target}}
            @data={{view.edge.data}}
            @sourceX={{view.sourceX}}
            @sourceY={{view.sourceY}}
            @targetX={{view.targetX}}
            @targetY={{view.targetY}}
            @sourcePosition={{view.sourcePosition}}
            @targetPosition={{view.targetPosition}}
            @selected={{view.selected}}
            @animated={{view.animated}}
          /></g>
      {{~/if~}}
    {{~/let~}}
  </template>
}
