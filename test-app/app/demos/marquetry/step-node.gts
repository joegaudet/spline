// A step of the AI flow: an icon by kind, the label, and the kind. It has no listener (FR-2).
import type { TOC } from '@ember/component/template-only'
import { htmlSafe } from '@ember/template'
import { Handle, type NodeProps } from '@spline-ts/ember'
import { KINDS, type FlowStep } from './model.ts'

const kindOf = (data: FlowStep['data']) => KINDS[data.kind]
const iconStyle = (data: FlowStep['data']) => htmlSafe(`background: ${KINDS[data.kind].color}`)

const StepNode: TOC<{ Args: NodeProps<FlowStep> }> = <template>
  <Handle @type="target" @position="left" />
  {{#let (kindOf @data) as |kind|}}
    <div class="mq-step" data-kind={{@data.kind}}>
      <span class="mq-icon" style={{iconStyle @data}} aria-hidden="true">{{kind.icon}}</span>
      <span class="mq-text">
        <span class="mq-label">{{@data.label}}</span>
        <span class="mq-kind">{{kind.title}}</span>
      </span>
    </div>
  {{/let}}
  <Handle @type="source" @position="right" />
</template>

export default StepNode
