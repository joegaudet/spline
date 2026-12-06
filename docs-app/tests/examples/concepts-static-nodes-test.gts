import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { ElementProbe, FlowHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import StaticNodes from 'docs-app/examples/concepts-static-nodes'

module('Example | concepts-static-nodes', function (hooks) {
  setupRenderingTest(hooks)

  test('a static node has no listener, and an engaged node mounts its toolbar', async function () {
    // #region count-listeners
    const probe = new ElementProbe().install()
    try {
      await render(<template><StaticNodes /></template>)
      const flow = new FlowHarness(ember())
      await flow.state.should.equal('ready')
      await flow.nodeListeners(probe).should.equal(0)
      await flow.toolbarNodeIds.should.deep.equal([])

      const parse = await flow.nodeWithId('parse')
      await parse.hover()
      await flow.engagedNodeIds.should.deep.equal(['parse'])
      await flow.toolbarNodeIds.should.deep.equal(['parse'])
      await parse.clickToolbarButton('Run')
      await parse.text.should.match(/^Parse \(1\)/)

      await parse.unhover()
      await flow.clickPane({ x: 8, y: 300 })
      await flow.toolbarNodeIds.should.deep.equal([])
      await flow.nodeListeners(probe).should.equal(0)
    } finally {
      probe.uninstall()
    }
    // #endregion
    await a11yAuditChecked()
  })
})
