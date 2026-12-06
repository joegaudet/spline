// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import userEvent from '@testing-library/user-event'
import { dom as domEnv } from '@harnessed-ts/dom'
import '@harnessed-ts/should/register'
import { ElementProbe, FlowHarness } from '../src/index.ts'

const dom = () => domEnv({ user: userEvent.setup() })

const show = (html: string) => {
  document.body.innerHTML = html
}

const FLOW = `
  <div data-testid="spline-flow" data-state="ready">
    <div data-testid="spline-viewport">
      <svg>
        <g data-testid="spline-edge" data-id="e1" data-source="a" data-target="b">
          <path data-testid="spline-edge-path" d="M10,20 C75,20 75,100.5 150,-1e1"></path>
        </g>
      </svg>
      <div>
        <div data-testid="spline-node" data-id="a" style="transform: translate(-12.5px, 40px)">Alpha
          <div data-testid="spline-handle" class="spline-handle source" data-handlepos="right"></div>
        </div>
        <div data-testid="spline-node" data-id="b">Beta
          <div data-testid="spline-handle" class="spline-handle target" data-handlepos="left"
            data-handleid="in"></div>
        </div>
      </div>
    </div>
  </div>`

describe('FlowHarness', () => {
  afterEach(() => show(''))

  it('reads the nodes in the order of the node layer', async () => {
    show(FLOW)
    const flow = new FlowHarness(dom())
    await flow.state.should.equal('ready')
    await flow.nodeCount.should.equal(2)
    await flow.nodeIds.should.deep.equal(['a', 'b'])
    await flow.nodeTexts.should.deep.equal(['Alpha', 'Beta'])
  })

  it('reads the position of a node from its transform', async () => {
    show(FLOW)
    const flow = new FlowHarness(dom())
    await (await flow.nodeWithId('a')).position.should.deep.equal({ x: -12.5, y: 40 })
    await (await flow.nodeWithId('b')).position.should.equal(null)
  })

  it('reads the handles of a node', async () => {
    show(FLOW)
    const node = await new FlowHarness(dom()).nodeWithId('b')
    const [handle] = await node.handles()
    await handle!.type.should.equal('target')
    await handle!.position.should.equal('left')
    await handle!.handleId.should.equal('in')
  })

  it('reads the sides of the handles of a node', async () => {
    show(FLOW)
    const flow = new FlowHarness(dom())
    await (await flow.nodeWithId('a')).handleSides.should.deep.equal(['right'])
  })

  it('reads an edge and the two ends of its path', async () => {
    show(FLOW)
    const flow = new FlowHarness(dom())
    await flow.edgeIds.should.deep.equal(['e1'])
    const edge = await flow.edgeWithId('e1')
    await edge.source.should.equal('a')
    await edge.target.should.equal('b')
    await edge.ends.should.deep.equal([
      { x: 10, y: 20 },
      { x: 150, y: -10 },
    ])
  })

  it('reads the first and the last point of an edge', async () => {
    show(FLOW)
    const edge = await new FlowHarness(dom()).edgeWithId('e1')
    await edge.sourcePoint.should.deep.equal({ x: 10, y: 20 })
    await edge.targetPoint.should.deep.equal({ x: 150, y: -10 })
  })

  it('reads the listeners and the modifiers on the node elements from a probe', async () => {
    show(FLOW)
    const probe = new ElementProbe().install()
    try {
      document
        .querySelector('[data-id="b"] [data-testid="spline-handle"]')!
        .addEventListener('pointerdown', () => {})
      document.querySelector('svg')!.addEventListener('click', () => {})
      const flow = new FlowHarness(dom())
      await flow.nodeListeners(probe).should.equal(1)
      const node = document.querySelector('[data-id="a"]')!
      const tree = [{ type: 'modifier', bounds: { firstNode: node }, children: [] }]
      await flow.nodeModifiers(probe, tree).should.equal(1)
    } finally {
      probe.uninstall()
    }
  })

  it('names the node of a missing id', async () => {
    show(FLOW)
    await expect(new FlowHarness(dom()).nodeWithId('z')).rejects.toThrow('the flow has no node z')
  })
})
