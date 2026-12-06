// A task of the shared flow: its label, and the name of the other user when that user selected
// it. It has no listener (FR-2).
import type { TOC } from '@ember/component/template-only'
import { htmlSafe } from '@ember/template'
import { Handle, type NodeProps } from '@spline-ts/ember'
import type { Task } from './model.ts'

const peerStyle = (node: Task) => htmlSafe(node.peer ? `--dt-peer: ${node.peer.color}` : '')

const TaskNode: TOC<{ Args: NodeProps<Task> }> = <template>
  <Handle @type="target" @position="left" />
  <div class="dt-task" data-peer={{@node.peer.name}} style={{peerStyle @node}}>
    {{@data.label}}
    {{#if @node.peer}}
      <span class="dt-peer-tag">{{@node.peer.name}}</span>
    {{/if}}
  </div>
  <Handle @type="source" @position="right" />
</template>

export default TaskNode
