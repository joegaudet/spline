import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { testId } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness, SplineHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import NodeResizerExample from 'docs-app/examples/components-node-resizer'

module('Example | components-node-resizer', function (hooks) {
  setupRenderingTest(hooks)

  test('the resizer mounts on the selected node, and a drag of a corner resizes it', async function () {
    await render(<template><NodeResizerExample /></template>)
    const flow = new FlowHarness(ember())
    const size = SplineHarness.at(ember(), testId('size'))
    await flow.state.should.equal('ready')
    await flow.resizerNodeIds.should.deep.equal([])
    const note = await flow.nodeWithId('note')
    await note.click()
    await flow.resizerNodeIds.should.deep.equal(['note'])
    await note.resizeBy('bottom', 0, 20)
    await size.text.should.equal('Size: 200 × 100')
    await note.resizeBy('bottom-right', 40, 20)
    await size.text.should.equal('Size: 240 × 120')
    await flow.clickPane({ x: 500, y: 280 })
    await flow.resizerNodeIds.should.deep.equal([])
    await a11yAuditChecked()
  })
})
