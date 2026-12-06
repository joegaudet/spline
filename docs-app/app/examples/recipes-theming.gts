import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { on } from '@ember/modifier'
import { Flow, type Node } from '@spline-ts/ember'

const nodes: Node[] = [
  { id: 'a', type: 'input', position: { x: 0, y: 0 }, data: { label: 'Light or dark' } },
  { id: 'b', position: { x: 220, y: 100 }, data: { label: 'Teal accent' }, selected: true },
]
const edges = [{ id: 'a-b', source: 'a', target: 'b' }]
const VIEWPORT = { x: 32, y: 40, zoom: 1 }

export default class Theming extends Component {
  @tracked dark = false

  toggle = () => {
    this.dark = !this.dark
  }

  <template>
    <div class='example-toolbar'>
      <button type='button' aria-pressed={{if this.dark 'true' 'false'}} {{on 'click' this.toggle}}>
        Dark
      </button>
    </div>
    {{! The .dark class on an element around the flow turns on the dark tokens. }}
    <div
      class='example-flow teal-flow {{if this.dark "dark"}}'
      data-state={{if this.dark 'dark' 'light'}}
      data-test-theme
    >
      <Flow
        @nodes={{nodes}}
        @edges={{edges}}
        @defaultViewport={{VIEWPORT}}
        @ariaLabel='Theme'
        as |flow|
      >
        <flow.Background />
        <flow.Controls />
      </Flow>
    </div>
  </template>
}
