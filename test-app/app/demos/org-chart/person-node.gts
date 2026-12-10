// A person of the org chart: initials, name, title, and a button that shows or hides the people
// under them. The button has no listener: Flow calls @onAction with its `data-spline-action`.
import type { TOC } from '@ember/component/template-only'
import { Button } from '@ember-joinery/ember'
import { Handle, type NodeProps } from '@spline-ts/ember'
import type { Person } from './people.ts'

const initials = (name: string) =>
  name
    .split(' ')
    .map(part => part[0])
    .join('')

const PersonNode: TOC<{ Args: NodeProps<Person> }> = <template>
  <Handle
    @type="target"
    @position={{if @targetPosition @targetPosition "top"}}
    @isConnectable={{false}}
  />
  <div class="oc-person" data-team={{@data.team}}>
    <span class="oc-avatar" aria-hidden="true">{{initials @data.label}}</span>
    <span class="oc-text">
      <span class="oc-name">{{@data.label}}</span>
      <span class="oc-title">{{@data.title}}</span>
    </span>
    {{#if @data.reports}}
      <Button
        @variant="outline"
        @size="xs"
        type="button"
        class="oc-toggle nodrag"
        data-spline-action="toggle-reports"
        aria-expanded={{if @data.collapsed "false" "true"}}
        aria-label="{{if
          @data.collapsed
          'Show'
          'Hide'
        }} the {{@data.reports}} reports of {{@data.label}}"
      >{{if @data.collapsed "+" "−"}}{{@data.reports}}</Button>
    {{/if}}
  </div>
  <Handle
    @type="source"
    @position={{if @sourcePosition @sourcePosition "bottom"}}
    @isConnectable={{false}}
  />
</template>

export default PersonNode
