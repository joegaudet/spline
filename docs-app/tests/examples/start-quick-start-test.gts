import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import QuickStart from 'docs-app/examples/start-quick-start'

module('Example | start-quick-start', function (hooks) {
  setupRenderingTest(hooks)

  test('shows three nodes and two edges, and a drag moves a node', async function () {
    await render(<template><QuickStart /></template>)
    // #region quick-start-test
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.nodeTexts.should.deep.equal(['Start', 'Do the work', 'Done'])
    await flow.edgeEnds('work-done').should.deep.equal({
      source: 'work:source',
      target: 'done:target',
    })
    const work = await flow.nodeWithId('work')
    await work.dragBy(80, 0)
    await work.position.should.deep.equal({ x: 80, y: 100 })
    // #endregion
    await a11yAuditChecked()
  })
})
