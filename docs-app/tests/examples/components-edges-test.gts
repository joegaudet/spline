import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import EdgesExample from 'docs-app/examples/components-edges'

module('Example | components-edges', function (hooks) {
  setupRenderingTest(hooks)

  test('each built-in edge type and the custom edge go from the source to the target', async function () {
    await render(<template><EdgesExample /></template>)
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.edgeIds.should.deep.equal(['default', 'straight', 'step', 'smoothstep', 'dashed'])
    for (const type of ['default', 'straight', 'step', 'smoothstep', 'dashed']) {
      await flow.edgeEnds(type).should.deep.equal({
        source: `${type}-from:source`,
        target: `${type}-to:target`,
      })
    }
    await a11yAuditChecked()
  })
})
