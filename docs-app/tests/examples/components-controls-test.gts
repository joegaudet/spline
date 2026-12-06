import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { testId } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { ControlsHarness, FlowHarness, SplineHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import ControlsExample from 'docs-app/examples/components-controls'

module('Example | components-controls', function (hooks) {
  setupRenderingTest(hooks)

  test('the controls zoom, fit the view and lock the flow', async function () {
    await render(<template><ControlsExample /></template>)
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    // #region controls-test
    const controls = new ControlsHarness(ember())
    await controls.position.should.equal('top-left')
    await controls.zoomIn()
    await flow.zoom.should.equal(1.2)
    await controls.zoomIn()
    await controls.zoomIn()
    await controls.isZoomInDisabled.should.equal(true)
    await controls.fitView()
    await flow.nodeIds.should.deep.equal(['a', 'b'])
    await controls.toggleLock()
    await controls.isLocked.should.equal(true)
    // #endregion
    await SplineHarness.at(ember(), testId('locked')).text.should.equal('Locked: yes')
    await a11yAuditChecked()
  })
})
