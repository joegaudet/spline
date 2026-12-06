import Component from '@glimmer/component'
import { modifier } from 'ember-modifier'
import type { NodeBase, NodeChange } from '@spline-ts/core'
import NodeWrapper from './node-wrapper.gts'
import { NodeMeasurer } from '../node-measurer.ts'
import type { FlowState } from '../flow-state.ts'
import type { NodeTypes } from '../types.ts'

export interface NodeLayerSignature<NodeType extends NodeBase> {
  Args: {
    flow: FlowState<NodeType>
    nodeTypes?: NodeTypes<NodeType>
    onNodesChange?: (changes: NodeChange<NodeType>[]) => void
  }
}

/**
 * The node elements. The layer has the only modifier: one ResizeObserver measures each node
 * element, so the nodes have none (FR-2).
 */
export default class NodeLayer<NodeType extends NodeBase> extends Component<
  NodeLayerSignature<NodeType>
> {
  get ids(): readonly string[] {
    return this.args.flow.nodeIds()
  }

  measure = modifier((layer: HTMLElement) => {
    const measurer = new NodeMeasurer(layer, (entries, scale) => {
      const changes = this.args.flow.measure(entries, scale)
      if (changes.length > 0) this.args.onNodesChange?.(changes)
    })
    return () => measurer.disconnect()
  })

  <template>
    <div class='spline-nodes' {{this.measure}}>
      {{~#each this.ids key='@identity' as |id|~}}
        <NodeWrapper @flow={{@flow}} @id={{id}} @nodeTypes={{@nodeTypes}} />
      {{~/each~}}
    </div>
  </template>
}
