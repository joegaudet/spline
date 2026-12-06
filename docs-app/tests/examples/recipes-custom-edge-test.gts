import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import CustomEdge from 'docs-app/examples/recipes-custom-edge'

module('Example | recipes-custom-edge', function (hooks) {
  setupRenderingTest(hooks)

  test('each edge has its path between the handles and its price label', async function () {
    await render(<template><CustomEdge /></template>)
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.edgeIds.should.deep.equal(['farm-mill', 'farm-bakery'])
    await (await flow.edgeWithId('farm-mill')).text.should.equal('$120')
    await (await flow.edgeWithId('farm-bakery')).text.should.equal('$80')
    await flow.edgeEnds('farm-bakery').should.deep.equal({
      source: 'farm:source',
      target: 'bakery:target',
    })
    await a11yAuditChecked()
  })
})
