import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { testId } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness, SplineHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import TutorialConnections from 'docs-app/examples/tutorial-connections'

module('Example | tutorial-connections', function (hooks) {
  setupRenderingTest(hooks)

  test('a text port does not connect to a number port, and connects to a text port', async function () {
    await render(<template><TutorialConnections /></template>)
    const flow = new FlowHarness(ember())
    const edgeCount = SplineHarness.at(ember(), testId('edge-count'))
    await flow.state.should.equal('ready')
    // #region connections-test
    const body = await (await flow.nodeWithId('webhook')).handleOf('source', 'body')
    const value = await (await flow.nodeWithId('log')).handleOf('target', 'value')
    await body.dragTo(value, { release: false })
    await value.validity.should.equal('invalid')
    await flow.releasePointer()
    await edgeCount.text.should.equal('Edges: 0')

    const text = await (await flow.nodeWithId('count')).handleOf('target', 'text')
    await body.dragTo(text)
    await edgeCount.text.should.equal('Edges: 1')
    // #endregion
    await flow.edgeEnds('xy-edge__webhookbody-counttext').should.deep.equal({
      source: 'webhook:source',
      target: 'count:target',
    })
    await a11yAuditChecked()
  })
})
