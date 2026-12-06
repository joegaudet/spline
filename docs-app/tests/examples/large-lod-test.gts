import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import LargeLod from 'docs-app/examples/large-lod'

module('Example | large-lod', function (hooks) {
  setupRenderingTest(hooks)

  test('below the threshold a canvas draws the 5,000 nodes, and above it the DOM shows the nodes in view', async function () {
    await render(<template><LargeLod /></template>)
    const flow = new FlowHarness(ember())
    // #region lod-test
    await flow.lodState.should.equal('on')
    await flow.lodBoxes.should.equal(5_000)
    await flow.lodEdges.should.equal(4_999)
    await flow.nodeCount.should.equal(0)

    await flow.wheel(-3000, { x: 40, y: 40 })
    await flow.zoom().should.be.above(0.3)
    await flow.lodState.should.equal('off')
    await flow.nodeCount().should.be.above(0)
    await flow.nodeCount().should.be.below(100)
    // #endregion
    await a11yAuditChecked()
  })
})
