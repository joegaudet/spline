import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { role, testId } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness, SplineHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import TutorialRun from 'docs-app/examples/tutorial-run'

const button = (name: string) => SplineHarness.at(ember(), role('button', { name }))

module('Example | tutorial-run', function (hooks) {
  setupRenderingTest(hooks)

  test('Run walks the steps in the order of the edges', async function () {
    await render(<template><TutorialRun /></template>)
    const flow = new FlowHarness(ember())
    const log = SplineHarness.at(ember(), testId('run'))
    await flow.state.should.equal('ready')
    // #region run-test
    await log.text.should.equal('Not run.')
    await button('Run').self.click()
    await log.text.should.equal('Webhook → Count words → Send email → Log number')
    await (await flow.nodeWithId('log')).text.should.match(/step 4/)
    // #endregion

    // Without the edge to Log number, Log number starts with Webhook.
    await flow.clickEdge('count-log')
    await flow.press('Delete')
    await button('Run').self.click()
    await log.text.should.equal('Webhook → Log number → Count words → Send email')
    await a11yAuditChecked()
  })
})
