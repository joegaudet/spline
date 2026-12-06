// The nodes of the price calculator. An input node shows its value. When the node is engaged
// (hover, focus or selection), it mounts a Formwright form, so a static node has no listener
// (FR-2). A field in a node does not start a drag: the pane controller ignores input and select.
import type { TOC } from '@ember/component/template-only'
import { htmlSafe } from '@ember/template'
import { Form } from '@ember-formwright/ember'
import { Handle, type NodeProps } from '@spline-ts/ember'
import { formatValue, type PriceData, type PriceNode } from './model.ts'

interface FormModel {
  value: number | null
}

/** A copy of the value for the form: the form writes its copy, and the flow keeps the node. */
const modelOf = (data: PriceData): FormModel => ({ value: data.value })
const stepOf = (data: PriceData) => (data.format === 'money' ? 0.5 : 1)

/** Makes the input node component. `edit` changes the value of a node (one history step). */
export function fieldNode(edit: (id: string, value: number | null) => void) {
  const onChange = (id: string) => (_path: string, value: unknown) =>
    edit(id, typeof value === 'number' && Number.isFinite(value) ? value : null)

  const FieldNode: TOC<{ Args: NodeProps<PriceNode> }> = <template>
    <div class="fw-node">
      {{#if @engaged}}
        <Form @model={{modelOf @data}} @name="node-{{@id}}" @onChange={{onChange @id}} as |f|>
          {{#if @data.options}}
            <f.Field
              @for="value"
              @control="select"
              @label={{@data.label}}
              @options={{@data.options}}
              @optionKey="value"
              @optionLabel="label"
              @storeKey={{true}}
            />
          {{else}}
            <f.Field
              @for="value"
              @control="number"
              @label={{@data.label}}
              @min={{0}}
              @step={{stepOf @data}}
            />
          {{/if}}
        </Form>
      {{else}}
        <span class="fw-node-label">{{@data.label}}</span>
        <span class="fw-node-value">{{formatValue @data}}</span>
      {{/if}}
    </div>
    <Handle @type="source" @position="right" />
  </template>

  return FieldNode
}

const at = (percent: number) => htmlSafe(`top: ${percent}%`)
const FORMULAS = { multiply: 'a × b', discount: 'a less b %', add: 'a + b' } as const
const formula = (data: PriceData) => (data.op ? FORMULAS[data.op] : '')

/** A calc node: two inputs, `a` and `b`, and its value. */
export const CalcNode: TOC<{ Args: NodeProps<PriceNode> }> = <template>
  <Handle @type="target" @position="left" @id="a" style={{at 30}} class="fw-port" />
  <Handle @type="target" @position="left" @id="b" style={{at 70}} class="fw-port" />
  <div class="fw-node fw-calc">
    <span class="fw-node-label">{{@data.label}}</span>
    <span class="fw-node-value" data-test-calc-value>{{formatValue @data}}</span>
    <span class="fw-formula">{{formula @data}}</span>
  </div>
  <Handle @type="source" @position="right" />
</template>
