// Gives the yielded flow to the demo once, when it renders: the demo calls `updateNodeData` from
// the forms in the nodes, which are outside the block of Flow.
import Component from '@glimmer/component'
import type Owner from '@ember/owner'
import type { NodeBase } from '@spline-ts/core'
import type { FlowApi } from '@spline-ts/ember'

interface FlowRefSignature<NodeType extends NodeBase> {
  Args: { flow: FlowApi<NodeType>; onFlow: (flow: FlowApi<NodeType>) => void }
}

export default class FlowRef<NodeType extends NodeBase> extends Component<
  FlowRefSignature<NodeType>
> {
  constructor(owner: Owner, args: FlowRefSignature<NodeType>['Args']) {
    super(owner, args)
    args.onFlow(args.flow)
  }
}
