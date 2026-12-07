import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { fn } from '@ember/helper'
import { Toggle } from '@ember-joinery/ember'
import { Flow, type BackgroundVariant, type Node } from '@spline-ts/ember'

const nodes: Node[] = [{ id: 'a', position: { x: 60, y: 60 }, data: { label: 'Drag the pane' } }]
const VARIANTS: BackgroundVariant[] = ['dots', 'lines', 'cross']

export default class BackgroundExample extends Component {
  @tracked variant: BackgroundVariant = 'dots'

  pick = (variant: BackgroundVariant) => {
    this.variant = variant
  }

  isPicked = (variant: BackgroundVariant) => variant === this.variant

  <template>
    <div class='example-toolbar' role='group' aria-label='Variant'>
      {{#each VARIANTS as |variant|}}
        <Toggle
          @variant='outline'
          @size='sm'
          @pressed={{this.isPicked variant}}
          @onPressedChange={{fn this.pick variant}}
        >{{variant}}</Toggle>
      {{/each}}
    </div>
    <div class='example-flow'>
      <Flow @nodes={{nodes}} @ariaLabel='Background' as |flow|>
        <flow.Background @variant={{this.variant}} @gap={{24}} />
      </Flow>
    </div>
  </template>
}
