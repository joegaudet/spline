import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { role, testId } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness, SplineHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import ViewportExample from 'docs-app/examples/concepts-viewport'

const button = (name: string) => SplineHarness.at(ember(), role('button', { name }))

module('Example | concepts-viewport', function (hooks) {
  setupRenderingTest(hooks)

  test('the buttons call the viewport API, and onViewportChange gets the viewport', async function () {
    await render(<template><ViewportExample /></template>)
    const flow = new FlowHarness(ember())
    const output = SplineHarness.at(ember(), testId('viewport'))
    await flow.state.should.equal('ready')
    await flow.nodeIds.should.deep.equal(['a', 'b'])

    await button('Zoom in').self.click()
    await flow.zoom.should.equal(1.2)
    await output.text.should.match(/zoom 1\.20$/)

    await button('Center on C').self.click()
    await flow.zoom.should.equal(1)
    await flow.nodeIds.should.include('c')

    await button('Fit view').self.click()
    await flow.nodeIds.should.deep.equal(['a', 'b', 'c'])
    await flow.nodeInset.should.be.above(19)
    await a11yAuditChecked()
  })
})
