import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import KeyboardExample from 'docs-app/examples/interaction-keyboard'

module('Example | interaction-keyboard', function (hooks) {
  setupRenderingTest(hooks)

  test('the arrow keys move the focus, Shift moves the node, and the live region tells it', async function () {
    await render(<template><KeyboardExample /></template>)
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    // #region keyboard
    await flow.tabStops.should.deep.equal(['plan'])
    await flow.focusNode('plan')
    await flow.press('ArrowRight')
    await flow.focusedNodeId.should.equal('build')
    await flow.press('ArrowDown', { shiftKey: true })
    await (await flow.nodeWithId('build')).position.should.deep.equal({ x: 180, y: 80 })
    await flow.liveText.should.equal('Step 2: Build is now at 180, 80.')
    await flow.press('z', { ctrlKey: true })
    await (await flow.nodeWithId('build')).position.should.deep.equal({ x: 180, y: 60 })
    // #endregion
    await a11yAuditChecked()
  })

  test('Enter selects the focused node, and Delete removes it with its edges', async function () {
    await render(<template><KeyboardExample /></template>)
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.focusNode('test')
    await flow.press('Enter')
    await flow.selectedNodeIds.should.deep.equal(['test'])
    await flow.press('Delete')
    await flow.nodeIds.should.deep.equal(['plan', 'build', 'ship'])
    await flow.edgeIds.should.deep.equal(['plan-build'])
    await flow.liveText.should.equal('Removed 1 step.')
  })
})
