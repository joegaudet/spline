import Component from '@glimmer/component'
import { modifier } from 'ember-modifier'
import type { NodeBase, NodeChange } from '@spline-ts/core'
import { translate } from '../i18n.ts'
import { messages } from '../messages.ts'
import { nodeView } from './node-view.ts'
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
 *
 * A node is a static node (DEC-5): a plain element with no listener and no modifier, and its node
 * component. The layer renders it in its loop, with a helper (`nodeView`) and no component of its
 * own: a component for each node cost more than the node element. The helper reads only the tag
 * of its node (DEC-8), so a node renders again only when it changes. The measure does not render
 * it again: `@width` and `@height` read the size tag. The template has no white space between its
 * tags: Glimmer makes a text node for each, in each node.
 */
export default class NodeLayer<NodeType extends NodeBase> extends Component<
  NodeLayerSignature<NodeType>
> {
  /** The role description of each node: one lookup for the layer, not one for each node. */
  get nodeRole(): string {
    return translate(this, messages.nodeRole)
  }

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
        {{~#let (nodeView @flow id @nodeTypes) as |view|~}}
          {{~#if view~}}
            <div
              class='{{view.className}}{{if view.status.engaged " engaged"}}'
              style={{view.style}}
              data-id={{id}}
              role='group'
              aria-roledescription={{this.nodeRole}}
              aria-label={{view.label}}
              tabindex={{view.status.tabIndex}}
              data-test-spline-node
            ><view.Component
                @node={{view.node}}
                @id={{id}}
                @data={{view.node.data}}
                @type={{view.type}}
                @selected={{view.selected}}
                @engaged={{view.status.engaged}}
                @sourcePosition={{view.sourcePosition}}
                @targetPosition={{view.targetPosition}}
                @width={{view.size.width}}
                @height={{view.size.height}}
              /></div>
          {{~/if~}}
        {{~/let~}}
      {{~/each~}}
    </div>
  </template>
}
