import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { testId } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness, SplineHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import HandleExample from 'docs-app/examples/components-handle'

module('Example | components-handle', function (hooks) {
  setupRenderingTest(hooks)

  test('a node with two target handles takes a connection on each one', async function () {
    await render(<template><HandleExample /></template>)
    const flow = new FlowHarness(ember())
    const output = SplineHarness.at(ember(), testId('handles'))
    await flow.state.should.equal('ready')
    const merge = await flow.nodeWithId('merge')
    await merge.handleSides.should.deep.equal(['left', 'left', 'right'])
    await output.text.should.equal('Target handles: x → first')

    // #region connect-to-handle
    const source = await (await flow.nodeWithId('y')).handleOf('source')
    const second = await merge.handleOf('target', 'second')
    await source.dragTo(second)
    // #endregion
    await output.text.should.equal('Target handles: x → first, y → second')
    await a11yAuditChecked()
  })
})
