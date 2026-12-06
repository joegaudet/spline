// @vitest-environment jsdom
import { afterEach, describe, it } from 'vitest'
import userEvent from '@testing-library/user-event'
import { dom as domEnv } from '@harnessed-ts/dom'
import '@harnessed-ts/should/register'
import { DemoHarness, FlowHarness } from '../src/index.ts'

const dom = () => domEnv({ user: userEvent.setup() })

const show = (html: string) => {
  document.body.innerHTML = html
}

const flow = (id: string, text: string) => `
  <div data-testid="spline-flow" data-state="ready">
    <div data-testid="spline-node" data-id="${id}">${text}</div>
  </div>`

const DEMO = `
  <div data-testid="demo" data-state="ready">
    <span data-testid="demo-mode" data-mode="in-page">In-page server</span>
    <section data-testid="demo-pane" data-pane="ana">${flow('a', 'Ana A')}</section>
    <section data-testid="demo-pane" data-pane="ben">${flow('a', 'Ben A')}</section>
    <label for="prompt">Prompt</label>
    <textarea id="prompt" data-testid="demo-prompt"></textarea>
    <button type="button" data-testid="demo-example">An order flow</button>
    <button type="button" data-testid="demo-example">A CI pipeline</button>
    <button type="button" data-testid="demo-run">Run</button>
    <p data-testid="demo-status">3 nodes</p>
  </div>`

describe('DemoHarness', () => {
  afterEach(() => show(''))

  it('reads the mode badge and the status', async () => {
    show(DEMO)
    const demo = new DemoHarness(dom())
    await demo.state.should.equal('ready')
    await demo.mode.should.equal('in-page')
    await demo.modeText.should.equal('In-page server')
    await demo.status.should.equal('3 nodes')
  })

  it('gives the flow of a pane by its name', async () => {
    show(DEMO)
    const demo = new DemoHarness(dom())
    await demo.paneNames.should.deep.equal(['ana', 'ben'])
    const ben: FlowHarness = await demo.paneFlow('ben')
    await ben.nodeTexts.should.deep.equal(['Ben A'])
  })

  it('types a prompt, and reads the example prompts', async () => {
    show(DEMO)
    const demo = new DemoHarness(dom())
    await demo.examples.should.deep.equal(['An order flow', 'A CI pipeline'])
    await demo.typePrompt('A flow')
    await demo.prompt.should.equal('A flow')
  })
})

describe('NodeHarness fields', () => {
  afterEach(() => show(''))

  it('fills a field of a node by its label, and reads it', async () => {
    show(`
      <div data-testid="spline-flow" data-state="ready">
        <div data-testid="spline-node" data-id="q">
          <label for="q-value">Quantity</label><input id="q-value" value="3">
        </div>
      </div>`)
    const node = await new FlowHarness(dom()).nodeWithId('q')
    await node.fieldValue('Quantity').should.equal('3')
    await node.fillField('Quantity', '7')
    await node.fieldValue('Quantity').should.equal('7')
  })
})
