import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import GroupsExample from 'docs-app/examples/components-groups'

module('Example | components-groups', function (hooks) {
  setupRenderingTest(hooks)

  test('a collapsed group hides its children, and a child stays in its group', async function () {
    await render(<template><GroupsExample /></template>)
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.nodeIds.should.deep.equal(['in', 'checks', 'auth', 'quota'])
    const group = await flow.nodeWithId('checks')
    await group.toggleCollapse()
    await flow.nodeIds.should.deep.equal(['in', 'checks'])
    await flow.edgeEnds('in-auth').should.deep.equal({
      source: 'in:source',
      target: 'checks:target',
    })
    await group.toggleCollapse()
    await flow.nodeIds.should.deep.equal(['in', 'checks', 'auth', 'quota'])
    // `extent: 'parent'` keeps the child in the group: the group is 220 wide.
    const quota = await flow.nodeWithId('quota')
    await quota.dragBy(400, 0)
    await quota.position.should.deep.equal({ x: 200 + 220 - 150, y: 150 })
    await a11yAuditChecked()
  })
})
