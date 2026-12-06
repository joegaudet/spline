import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { role, testId } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness, SplineHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import Theming from 'docs-app/examples/recipes-theming'

module('Example | recipes-theming', function (hooks) {
  setupRenderingTest(hooks)

  test('the flow passes the audit in the light and the dark scheme', async function () {
    await render(<template><Theming /></template>)
    const flow = new FlowHarness(ember())
    const theme = SplineHarness.at(ember(), testId('theme'))
    await flow.state.should.equal('ready')
    await theme.state.should.equal('light')
    await a11yAuditChecked()
    await SplineHarness.at(ember(), role('button', { name: 'Dark' })).self.click()
    await theme.state.should.equal('dark')
    await a11yAuditChecked()
  })
})
