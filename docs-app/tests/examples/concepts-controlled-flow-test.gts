import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { testId } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness, SplineHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import ControlledFlow from 'docs-app/examples/concepts-controlled-flow'

module('Example | concepts-controlled-flow', function (hooks) {
  setupRenderingTest(hooks)

  test('a connection goes to onConnect, and addEdge adds the edge', async function () {
    await render(<template><ControlledFlow /></template>)
    const flow = new FlowHarness(ember())
    const edgeList = SplineHarness.at(ember(), testId('edge-list'))
    await flow.state.should.equal('ready')
    await edgeList.text.should.equal('Edges: a → c')

    const source = await (await flow.nodeWithId('b')).handleOf('source')
    const target = await (await flow.nodeWithId('c')).handleOf('target')
    await source.dragTo(target)
    await edgeList.text.should.equal('Edges: a → c, b → c')
    await flow.edgeEnds('xy-edge__b-c').should.deep.equal({
      source: 'b:source',
      target: 'c:target',
    })

    await flow.clickEdge('a-c')
    await flow.selectedEdgeIds.should.deep.equal(['a-c'])
    await flow.press('Delete')
    await edgeList.text.should.equal('Edges: b → c')
    await a11yAuditChecked()
  })
})
