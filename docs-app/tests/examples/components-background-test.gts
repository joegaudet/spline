import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { role } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { BackgroundHarness, FlowHarness, SplineHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import BackgroundExample from 'docs-app/examples/components-background'

module('Example | components-background', function (hooks) {
  setupRenderingTest(hooks)

  test('the background shows the variant, and its pattern follows the pan', async function () {
    await render(<template><BackgroundExample /></template>)
    const flow = new FlowHarness(ember())
    const background = new BackgroundHarness(ember())
    await flow.state.should.equal('ready')
    await background.variant.should.equal('dots')
    await background.gap.should.equal(24)
    await SplineHarness.at(ember(), role('button', { name: 'lines' })).self.click()
    await background.variant.should.equal('lines')
    await flow.panBy(30, 0, { from: { x: 400, y: 280 } })
    await background.patternX.should.equal(await flow.viewportX())
    await a11yAuditChecked()
  })
})
