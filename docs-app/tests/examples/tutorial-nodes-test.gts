import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import TutorialNodes from 'docs-app/examples/tutorial-nodes'

module('Example | tutorial-nodes', function (hooks) {
  setupRenderingTest(hooks)

  test('each node has a handle for each port, and the edges go between the ports', async function () {
    await render(<template><TutorialNodes /></template>)
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.nodeIds.should.deep.equal(['webhook', 'count', 'email', 'log'])
    // #region nodes-test
    const count = await flow.nodeWithId('count')
    await count.handleSides.should.deep.equal(['left', 'right'])
    await (await count.handleOf('target', 'text')).handleId.should.equal('text')
    await (await count.handleOf('source', 'count')).handleId.should.equal('count')
    await flow.edgeEnds('count-log').should.deep.equal({
      source: 'count:source',
      target: 'log:target',
    })
    // #endregion
    await a11yAuditChecked()
  })
})
