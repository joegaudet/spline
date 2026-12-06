import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { role } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness, SplineHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import TutorialUndoDelete from 'docs-app/examples/tutorial-undo-delete'

const button = (name: string) => SplineHarness.at(ember(), role('button', { name }))

module('Example | tutorial-undo-delete', function (hooks) {
  setupRenderingTest(hooks)

  test('Delete removes the selected node and its edges, and Undo and Redo work', async function () {
    await render(<template><TutorialUndoDelete /></template>)
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    // #region undo-test
    await (await flow.nodeWithId('count')).click()
    await button('Delete').self.click()
    await flow.nodeIds.should.deep.equal(['webhook', 'email', 'log'])
    await flow.edgeIds.should.deep.equal(['webhook-email'])
    await button('Undo').self.click()
    await flow.nodeIds.should.deep.equal(['webhook', 'count', 'email', 'log'])
    await flow.edgeIds.should.deep.equal(['webhook-count', 'webhook-email', 'count-log'])
    await button('Redo').self.click()
    await flow.nodeIds.should.deep.equal(['webhook', 'email', 'log'])
    // #endregion
    await a11yAuditChecked()
  })
})
