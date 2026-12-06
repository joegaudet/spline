// @vitest-environment jsdom
import { afterEach, describe, it } from 'vitest'
import userEvent from '@testing-library/user-event'
import { dom as domEnv } from '@harnessed-ts/dom'
import { Harness, testId } from '@harnessed-ts/core'
import '@harnessed-ts/should/register'
import { SplineHarness } from '../src/index.ts'

/** A harness the way WI-18 writes one: a subclass with its own host. */
@Harness({ host: testId('flow') })
class FlowHarness extends SplineHarness {}

const dom = () => domEnv({ user: userEvent.setup() })

const show = (html: string) => {
  document.body.innerHTML = html
}

describe('SplineHarness', () => {
  afterEach(() => show(''))

  it('reads the state and the text of the host of a subclass', async () => {
    show('<span data-testid="flow" data-state="ready"> 12 nodes · 9 edges </span>')
    const flow = new FlowHarness(dom())
    await flow.state.should.equal('ready')
    await flow.text.should.equal('12 nodes · 9 edges')
  })

  it('gives null for a host with no state', async () => {
    show('<span data-testid="flow">Flow</span>')
    await new FlowHarness(dom()).state.should.be.null()
  })

  it('reads any host with `at`, and is absent when the host is not there', async () => {
    show('<output data-testid="minimap" data-state="visible">Mini map</output>')
    const status = SplineHarness.at(dom(), testId('minimap'))
    await status.state.should.equal('visible')
    await SplineHarness.at(dom(), testId('palette')).should.be.absent()
  })

  it('finds its own host by default', async () => {
    show('<div data-testid="spline" data-state="ready">Spline</div>')
    await new SplineHarness(dom()).state.should.equal('ready')
  })
})
