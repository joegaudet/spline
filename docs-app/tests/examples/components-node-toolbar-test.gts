import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import NodeToolbarExample from 'docs-app/examples/components-node-toolbar'

module('Example | components-node-toolbar', function (hooks) {
  setupRenderingTest(hooks)

  test('the toolbar of the selected node changes its status', async function () {
    await render(<template><NodeToolbarExample /></template>)
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.toolbarNodeIds.should.deep.equal([])
    const budget = await flow.nodeWithId('budget')
    await budget.click()
    await flow.toolbarNodeIds.should.deep.equal(['budget'])
    await budget.clickToolbarButton('Approve')
    await budget.text.should.match(/^Budget: approved/)
    await (await flow.nodeWithId('design')).text.should.match(/^Design: draft/)
    // A click in the toolbar does not move the node.
    await budget.position.should.deep.equal({ x: 240, y: 0 })
    await a11yAuditChecked()
  })
})
