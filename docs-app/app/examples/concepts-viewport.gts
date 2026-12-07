import Component from '@glimmer/component'
import { tracked } from '@glimmer/tracking'
import { on } from '@ember/modifier'
import { fn } from '@ember/helper'
import { Button } from '@ember-joinery/ember'
import { Flow, type FlowApi, type Node } from '@spline-ts/ember'
import type { Viewport } from '@spline-ts/core'

const nodes: Node[] = [
  { id: 'a', position: { x: 0, y: 0 }, data: { label: 'A' } },
  { id: 'b', position: { x: 240, y: 80 }, data: { label: 'B' } },
  { id: 'c', position: { x: 900, y: 400 }, data: { label: 'C, far away' } },
]
const edges = [
  { id: 'a-b', source: 'a', target: 'b' },
  { id: 'b-c', source: 'b', target: 'c' },
]
const VIEWPORT = { x: 40, y: 40, zoom: 1 }

export default class ViewportExample extends Component {
  @tracked viewport: Viewport = VIEWPORT

  onViewportChange = (viewport: Viewport) => {
    this.viewport = viewport
  }

  // #region viewport-api
  zoomIn = (flow: FlowApi) => flow.zoomIn()
  fit = (flow: FlowApi) => flow.fitView({ padding: '20px' })
  centerOnC = (flow: FlowApi) => flow.setCenter(975, 420, { zoom: 1 })
  // #endregion

  get text(): string {
    const { x, y, zoom } = this.viewport
    return `x ${Math.round(x)}, y ${Math.round(y)}, zoom ${zoom.toFixed(2)}`
  }

  <template>
    <div class='example-flow'>
      <Flow
        @nodes={{nodes}}
        @edges={{edges}}
        @defaultViewport={{VIEWPORT}}
        @onViewportChange={{this.onViewportChange}}
        @ariaLabel='Viewport'
        as |flow|
      >
        <div class='spline-panel spline-panel-top-right example-toolbar'>
          <Button
            @variant='outline'
            @size='sm'
            type='button'
            {{on 'click' (fn this.zoomIn flow)}}
          >Zoom in</Button>
          <Button @variant='outline' @size='sm' type='button' {{on 'click' (fn this.fit flow)}}>Fit
            view</Button>
          <Button
            @variant='outline'
            @size='sm'
            type='button'
            {{on 'click' (fn this.centerOnC flow)}}
          >Center on C</Button>
        </div>
      </Flow>
    </div>
    <output data-test-viewport>Viewport: {{this.text}}</output>
  </template>
}
