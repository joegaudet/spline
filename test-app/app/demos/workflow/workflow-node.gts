// A step of the workflow editor: an icon, a title, a detail line, the run status, and its typed
// ports. It has no listener (FR-2). The toolbar mounts only when the step is engaged.
import type { TOC } from '@ember/component/template-only'
import { htmlSafe } from '@ember/template'
import { Handle, NodeToolbar, type NodeProps } from '@spline-ts/ember'
import { KINDS, type Port, type Step } from './model.ts'

/** The ports of one side, with their place on the side of the step. */
const placed = (ports: readonly Port[]) =>
  ports.map((port, index) => ({
    ...port,
    style: htmlSafe(`top: ${((index + 1) * 100) / (ports.length + 1)}%`),
  }))

const kindOf = (data: Step['data']) => KINDS[data.kind] ?? KINDS['http']!
const iconStyle = (data: Step['data']) => htmlSafe(`background: ${kindOf(data).color}`)
const statusText = (data: Step['data']) =>
  data.status === 'running' ? 'Running' : data.status === 'done' ? 'Done' : ''

const WorkflowNode: TOC<{ Args: NodeProps<Step> }> = <template>
  {{#let (kindOf @data) as |kind|}}
    <div class="wf-step" data-status={{@data.status}}>
      <span class="wf-icon" style={{iconStyle @data}} aria-hidden="true">{{kind.icon}}</span>
      <span class="wf-text">
        <span class="wf-title">{{@data.label}}</span>
        <span class="wf-detail">{{@data.detail}}</span>
      </span>
      {{#if (statusText @data)}}
        <span class="wf-status">{{statusText @data}}</span>
      {{/if}}
    </div>
    {{#each (placed kind.inputs) as |port|}}
      <Handle
        @type="target"
        @position="left"
        @id={{port.id}}
        class="wf-port wf-port-{{port.type}}"
        style={{port.style}}
        data-port-type={{port.type}}
      />
    {{/each}}
    {{#each (placed kind.outputs) as |port|}}
      <Handle
        @type="source"
        @position="right"
        @id={{port.id}}
        class="wf-port wf-port-{{port.type}}"
        style={{port.style}}
        data-port-type={{port.type}}
      >{{#if port.label}}<span class="wf-port-label">{{port.label}}</span>{{/if}}</Handle>
    {{/each}}
    {{#if @engaged}}
      <NodeToolbar @label="Step {{@data.label}}">
        <span class="wf-toolbar-text">{{kind.title}}:
          {{kind.inputs.length}}
          in,
          {{kind.outputs.length}}
          out</span>
      </NodeToolbar>
    {{/if}}
  {{/let}}
</template>

export default WorkflowNode
