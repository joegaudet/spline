import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import CustomNode from 'docs-app/examples/recipes-custom-node'

module('Example | recipes-custom-node', function (hooks) {
  setupRenderingTest(hooks)

  test('a person card shows its data, its handles and its selection', async function () {
    await render(<template><CustomNode /></template>)
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    const ada = await flow.nodeWithId('ada')
    await ada.text.should.match(/Ada\s+Lead/)
    await ada.handleSides.should.deep.equal(['top', 'bottom'])
    await flow.edgeEnds('ada-cy').should.deep.equal({ source: 'ada:source', target: 'cy:target' })
    await ada.click()
    await ada.isSelected.should.equal(true)
    await a11yAuditChecked()
  })
})
