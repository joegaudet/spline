import type { TOC } from '@ember/component/template-only'
import { htmlSafe } from '@ember/template'
import { Handle, type NodeProps } from '@spline-ts/ember'
import { KINDS, type Port, type StepNode } from './kinds.ts'

// #region node
const kindOf = (type: string) => KINDS[type] ?? { label: type, inputs: [], outputs: [] }

/** The top of the handle of port `index` of `count`, as a style. */
const top = (index: number, count: number) => htmlSafe(`top: ${((index + 1) * 100) / (count + 1)}%`)

const PortList: TOC<{ Args: { ports: Port[]; side: 'in' | 'out' } }> = <template>
  <ul class='wf-ports wf-ports-{{@side}}'>
    {{#each @ports as |port|}}<li>{{port.id}}: {{port.type}}</li>{{/each}}
  </ul>
</template>

/** A step of the workflow: a target handle for each input, a source handle for each output. */
const WorkflowNode: TOC<{ Args: NodeProps<StepNode> }> = <template>
  {{#let (kindOf @type) as |kind|}}
    {{#each kind.inputs as |port index|}}
      <Handle
        @type='target'
        @position='left'
        @id={{port.id}}
        class='wf-handle wf-{{port.type}}'
        style={{top index kind.inputs.length}}
      />
    {{/each}}
    <div class='wf-node {{if @data.done "wf-done"}}'>
      <strong>{{@data.label}}</strong>
      {{#if @data.done}}<span class='wf-badge'>step {{@data.done}}</span>{{/if}}
      <div class='wf-port-columns'>
        <PortList @ports={{kind.inputs}} @side='in' />
        <PortList @ports={{kind.outputs}} @side='out' />
      </div>
    </div>
    {{#each kind.outputs as |port index|}}
      <Handle
        @type='source'
        @position='right'
        @id={{port.id}}
        class='wf-handle wf-{{port.type}}'
        style={{top index kind.outputs.length}}
      />
    {{/each}}
  {{/let}}
</template>

export const nodeTypes = {
  webhook: WorkflowNode,
  count: WorkflowNode,
  email: WorkflowNode,
  log: WorkflowNode,
}
// #endregion
