import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { testId } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness, SplineHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import ConnectExample from 'docs-app/examples/interaction-connect'

module('Example | interaction-connect', function (hooks) {
  setupRenderingTest(hooks)

  test('isValidConnection refuses a connection to Locked, and a valid drop connects', async function () {
    await render(<template><ConnectExample /></template>)
    const flow = new FlowHarness(ember())
    const edgeList = SplineHarness.at(ember(), testId('edge-list'))
    await flow.state.should.equal('ready')
    // #region refuse
    const source = await (await flow.nodeWithId('a')).handleOf('source')
    const locked = await (await flow.nodeWithId('locked')).handleOf('target')
    await source.dragTo(locked, { release: false })
    await flow.hasConnectionLine.should.equal(true)
    await locked.validity.should.equal('invalid')
    await flow.releasePointer()
    await edgeList.text.should.equal('Edges: none')
    // #endregion

    const c = await (await flow.nodeWithId('c')).handleOf('target')
    await source.dragTo(c, { release: false })
    await c.validity.should.equal('valid')
    await flow.releasePointer()
    await edgeList.text.should.equal('Edges: a → c')
    await flow.edgeEnds('xy-edge__a-c').should.deep.equal({
      source: 'a:source',
      target: 'c:target',
    })
    await a11yAuditChecked()
  })
})
