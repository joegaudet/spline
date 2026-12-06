import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness, drag, watch } from '@spline-ts/test-support'
import type { Connection } from '@spline-ts/core'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import ApprovalFlow from 'docs-app/examples/recipes-testing'

module('Example | recipes-testing', function (hooks) {
  setupRenderingTest(hooks)

  // #region testing
  test('a connection from Request to Reject goes to @onConnect', async function () {
    const connections: Connection[] = []
    const record = (connection: Connection) => connections.push(connection)
    await render(<template><ApprovalFlow @onConnect={{record}} /></template>)

    // FlowHarness reads the flow after the render settles.
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.nodeTexts.should.deep.equal(['Request', 'Approve', 'Reject'])

    // NodeHarness finds the handles of a node, and drags a connection between them.
    const request = await flow.nodeWithId('request')
    const reject = await flow.nodeWithId('reject')
    await (await request.handleOf('source')).dragTo(await reject.handleOf('target'))

    // watch() gives a value of the test a `should`, as a harness method has.
    await watch(ember(), () => connections).value.should.deep.equal([
      { source: 'request', sourceHandle: null, target: 'reject', targetHandle: null },
    ])
    await flow.edgeEnds('xy-edge__request-reject').should.deep.equal({
      source: 'request:source',
      target: 'reject:target',
    })

    // The pointer driver sends Pointer Events: here a finger pans the pane.
    const from = await flow.panePoint({ x: 500, y: 280 })
    await drag(from, { x: from.x - 50, y: from.y }, { pointerType: 'touch' })
    await flow.viewportX().should.be.below(0)
    await a11yAuditChecked()
  })
  // #endregion
})
