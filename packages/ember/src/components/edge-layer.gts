import Component from '@glimmer/component'
import type { EdgeBase, NodeBase } from '@spline-ts/core'
import EdgeWrapper from './edge-wrapper.gts'
import type { FlowState } from '../flow-state.ts'
import type { EdgeTypes } from '../types.ts'

export interface EdgeLayerSignature<NodeType extends NodeBase, EdgeType extends EdgeBase> {
  Args: {
    flow: FlowState<NodeType, EdgeType>
    edgeTypes?: EdgeTypes<EdgeType>
  }
}

/** The edges: one SVG under the nodes, in flow units. */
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
        <EdgeWrapper @flow={{@flow}} @id={{id}} @edgeTypes={{@edgeTypes}} />
      {{~/each~}}
    </svg>
  </template>
}
