import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { role } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness, SplineHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import LayoutApply from 'docs-app/examples/layout-apply'

const button = (name: string) => SplineHarness.at(ember(), role('button', { name }))

module('Example | layout-apply', function (hooks) {
  setupRenderingTest(hooks)

  test('applyLayout moves the nodes in an animation, and undo puts them back', async function () {
    await render(<template><LayoutApply /></template>)
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await button('Arrange in a row').self.click()
    await (await flow.nodeWithId('store')).position.should.deep.equal({ x: 540, y: 100 })
    await flow.edgeEnds('check-store').should.deep.equal({
      source: 'check:source',
      target: 'store:target',
    })
    await button('Undo').self.click()
    await (await flow.nodeWithId('store')).position.should.deep.equal({ x: 60, y: 90 })
    await a11yAuditChecked()
  })
})
