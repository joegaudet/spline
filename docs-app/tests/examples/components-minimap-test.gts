import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness, MiniMapHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import MiniMapExample from 'docs-app/examples/components-minimap'

module('Example | components-minimap', function (hooks) {
  setupRenderingTest(hooks)

  test('the minimap shows all 24 nodes, and a drag on it pans the flow', async function () {
    await render(<template><MiniMapExample /></template>)
    const flow = new FlowHarness(ember())
    const minimap = new MiniMapHarness(ember())
    await flow.state.should.equal('ready')
    await flow.nodeCount().should.be.below(24)
    await minimap.nodeCount.should.equal(24)
    await minimap.label.should.equal('Mini map')
    await minimap.dragBy(20, 0)
    await flow.viewportX().should.be.below(-10)
    await a11yAuditChecked()
  })
})
