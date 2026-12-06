import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import FlowArguments from 'docs-app/examples/components-flow'

module('Example | components-flow', function (hooks) {
  setupRenderingTest(hooks)

  test('a drag snaps to the grid of @snapGrid, and the zoom stops at @maxZoom', async function () {
    await render(<template><FlowArguments /></template>)
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.nodeIds.should.deep.equal(['a', 'b', 'c'])
    const b = await flow.nodeWithId('b')
    await b.dragBy(37, 12)
    await b.position.should.deep.equal({ x: 240, y: 120 })
    await flow.wheel(-2000)
    await flow.zoom.should.equal(1.5)
    await a11yAuditChecked()
  })
})
