import Component from '@glimmer/component'
import type { EdgeBase, NodeBase } from '@spline-ts/core'
import { edgeView } from './edge-view.ts'
import type { FlowState } from '../flow-state.ts'
import type { EdgeTypes } from '../types.ts'

export interface EdgeLayerSignature<NodeType extends NodeBase, EdgeType extends EdgeBase> {
  Args: {
    flow: FlowState<NodeType, EdgeType>
    edgeTypes?: EdgeTypes<EdgeType>
  }
}

/**
 * The edges: one SVG under the nodes, in flow units. As the node layer, the layer renders each
 * edge in its loop with a helper (`edgeView`) and no component of its own, and the template has
 * no white space between its tags.
 */
export default class EdgeLayer<
  NodeType extends NodeBase,
  EdgeType extends EdgeBase,
> extends Component<EdgeLayerSignature<NodeType, EdgeType>> {
  get ids(): readonly string[] {
    return this.args.flow.edgeIds()
  }

  <template>
    <svg class='spline-edges' aria-hidden='true'>
      {{~#each this.ids key='@identity' as |id|~}}
        {{~#let (edgeView @flow id @edgeTypes) as |view|~}}
          {{~#if view~}}
            <g
              class={{view.className}}
              data-id={{id}}
              data-source={{view.edge.source}}
              data-target={{view.edge.target}}
              data-test-spline-edge
            ><view.Component
                @edge={{view.edge}}
                @id={{id}}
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
      {{~/each~}}
    </svg>
  </template>
}
