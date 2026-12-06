// @vitest-environment jsdom
import { afterEach, describe, it } from 'vitest'
import userEvent from '@testing-library/user-event'
import { dom as domEnv } from '@harnessed-ts/dom'
import '@harnessed-ts/should/register'
import { StatechartHarness } from '../src/index.ts'

const dom = () => domEnv({ user: userEvent.setup() })

const show = (html: string) => {
  document.body.innerHTML = html
}

const VIEWER = `
  <div data-testid="spline-statechart" data-state="ready">
    <div data-testid="spline-flow" data-state="ready">
      <svg>
        <g data-testid="spline-edge" data-id="idle->loading:load" class="spline-edge spline-sc-taken spline-sc-taken-b"><text> load [ready] </text></g>
        <g data-testid="spline-edge" data-id="loading->idle:cancel" class="spline-edge"></g>
      </svg>
      <div data-testid="spline-node" data-id="idle" class="spline-node spline-sc spline-sc-atomic" aria-label="idle, state">idle</div>
      <div data-testid="spline-node" data-id="loading" class="spline-node spline-sc spline-sc-compound spline-sc-active" aria-label="loading, compound state, active">loading</div>
      <div data-testid="spline-node" data-id="loading.fetching" class="spline-node spline-sc spline-sc-atomic spline-sc-active" aria-label="fetching, state, active">fetching</div>
    </div>
    <div data-testid="spline-statechart-live" role="status"> Active: loading.fetching </div>
  </div>`

describe('StatechartHarness', () => {
  afterEach(() => show(''))

  it('reads the active states, the flashed edges and the live region', async () => {
    show(VIEWER)
    const chart = new StatechartHarness(dom())
    await chart.state.should.equal('ready')
    await chart.activeStateIds.should.deep.equal(['loading', 'loading.fetching'])
    await chart.flashedEdgeIds.should.deep.equal(['idle->loading:load'])
    await chart.liveText.should.equal('Active: loading.fetching')
    await chart.stateLabel('loading').should.equal('loading, compound state, active')
    await chart.flow.nodeCount.should.equal(3)
    await chart.edgeLabel('idle->loading:load').should.equal('load [ready]')
  })
})
