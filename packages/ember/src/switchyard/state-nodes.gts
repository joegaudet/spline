// The node components of the statechart viewer. Each one is template-only, with no listener and
// no modifier (FR-2). The handles are not connectable: a viewer does not edit the machine.
import type { TOC } from '@ember/component/template-only'
import Handle from '../components/handle.gts'
import type { NodeProps } from '../types.ts'
import type { StatechartNode, StatechartNodeData } from './convert.ts'

/** The text of a state: its key, or `H` and `H*` for a history state. */
const textOf = (data: StatechartNodeData): string =>
  data.kind === 'history' ? (data.history === 'deep' ? 'H*' : 'H') : data.label

const isKind = (data: StatechartNodeData, kind: string): boolean => data.kind === kind

/** An atomic, final or history state. */
export const StateNode: TOC<{ Args: NodeProps<StatechartNode> }> = <template>
  <Handle @type='target' @position={{@node.targetPosition}} @isConnectable={{false}} /><span
    class='spline-sc-label'
  >{{textOf @data}}</span><Handle
    @type='source'
    @position={{@node.sourcePosition}}
    @isConnectable={{false}}
  />
</template>

/** A compound or parallel state, or a region: a box around its children, with a header. */
export const StateGroupNode: TOC<{ Args: NodeProps<StatechartNode> }> = <template>
  <Handle @type='target' @position={{@node.targetPosition}} @isConnectable={{false}} /><div
    class='spline-sc-header'
  ><span class='spline-sc-label'>{{@data.label}}</span>{{#if (isKind @data 'parallel')}}<span
        class='spline-sc-tag'
      >parallel</span>{{/if}}</div><Handle
    @type='source'
    @position={{@node.sourcePosition}}
    @isConnectable={{false}}
  />
</template>

/** The initial marker (a dot) or the "any state" marker. Edges only start here. */
export const MarkerNode: TOC<{ Args: NodeProps<StatechartNode> }> = <template>
  {{#if (isKind @data 'any')}}<span class='spline-sc-label'>{{@data.label}}</span>{{/if}}<Handle
    @type='source'
    @position={{@node.sourcePosition}}
    @isConnectable={{false}}
  />
</template>
