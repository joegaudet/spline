import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { role } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness, SplineHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import UndoRecipe from 'docs-app/examples/recipes-undo'

const button = (name: string) => SplineHarness.at(ember(), role('button', { name }))

module('Example | recipes-undo', function (hooks) {
  setupRenderingTest(hooks)

  test('recordHistory makes a change of the app one step of the history', async function () {
    await render(<template><UndoRecipe /></template>)
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await button('Upper case').self.click()
    await flow.nodeTexts.should.deep.equal(['ALPHA', 'BETA'])
    await button('Rename B').self.click()
    await flow.nodeTexts.should.deep.equal(['ALPHA', 'Gamma'])
    await button('Undo').self.click()
    await flow.nodeTexts.should.deep.equal(['ALPHA', 'BETA'])
    await button('Undo').self.click()
    await flow.nodeTexts.should.deep.equal(['Alpha', 'Beta'])
    await button('Redo').self.click()
    await flow.nodeTexts.should.deep.equal(['ALPHA', 'BETA'])
    await a11yAuditChecked()
  })
})
