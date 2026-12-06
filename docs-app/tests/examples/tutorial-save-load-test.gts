import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { role, testId } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness, SplineHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import TutorialSaveLoad from 'docs-app/examples/tutorial-save-load'

const button = (name: string) => SplineHarness.at(ember(), role('button', { name }))

module('Example | tutorial-save-load', function (hooks) {
  setupRenderingTest(hooks)

  test('Load puts back the saved workflow, and Undo takes the load back', async function () {
    await render(<template><TutorialSaveLoad /></template>)
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await button('Save').self.click()
    await SplineHarness.at(ember(), testId('saved')).text.should.match(/^Saved \d+ characters\.$/)

    const email = await flow.nodeWithId('email')
    await email.dragBy(0, 60)
    await email.position.should.deep.equal({ x: 230, y: 250 })
    await button('Load').self.click()
    await email.position.should.deep.equal({ x: 230, y: 170 })
    await button('Undo').self.click()
    await email.position.should.deep.equal({ x: 230, y: 250 })
    await a11yAuditChecked()
  })
})
