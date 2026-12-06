import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import Installation from 'docs-app/examples/start-installation'

module('Example | start-installation', function (hooks) {
  setupRenderingTest(hooks)

  test('the smallest flow renders one node with the styles of Spline', async function () {
    await render(<template><Installation /></template>)
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.nodeTexts.should.deep.equal(['Hello, Spline'])
    await (await flow.nodeWithId('hello')).handleSides.should.deep.equal(['top', 'bottom'])
    await a11yAuditChecked()
  })
})
