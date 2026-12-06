import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { ControlsHarness, FlowHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import TouchExample from 'docs-app/examples/interaction-touch'

module('Example | interaction-touch', function (hooks) {
  setupRenderingTest(hooks)

  test('a finger selects, drags, connects and pans', async function () {
    await render(<template><TouchExample /></template>)
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    // #region touch
    const touch = { pointerType: 'touch' } as const
    await (await flow.nodeWithId('a')).click(touch)
    await flow.selectedNodeIds.should.deep.equal(['a'])
    await (await flow.nodeWithId('c')).dragBy(40, 20, touch)
    await (await flow.nodeWithId('c')).position.should.deep.equal({ x: 280, y: 180 })

    const source = await (await flow.nodeWithId('a')).handleOf('source')
    const target = await (await flow.nodeWithId('b')).handleOf('target')
    await source.dragTo(target, touch)
    await flow.edgeIds.should.deep.equal(['xy-edge__a-b'])

    await flow.panBy(-60, 0, { ...touch, from: { x: 500, y: 280 } })
    await flow.viewportX().should.be.below(0)
    await new ControlsHarness(ember()).zoomIn(touch)
    await flow.zoom.should.equal(1.2)
    // #endregion
    await a11yAuditChecked()
  })
})
