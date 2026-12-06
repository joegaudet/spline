import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { testId } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness, SplineHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import SelectionDrag from 'docs-app/examples/interaction-selection-drag'

module('Example | interaction-selection-drag', function (hooks) {
  setupRenderingTest(hooks)

  test('a click, Shift and a selection box select nodes', async function () {
    await render(<template><SelectionDrag /></template>)
    const flow = new FlowHarness(ember())
    const selected = SplineHarness.at(ember(), testId('selected'))
    await flow.state.should.equal('ready')
    // #region select
    await (await flow.nodeWithId('a')).click()
    await flow.selectedNodeIds.should.deep.equal(['a'])
    await (await flow.nodeWithId('b')).click({ shiftKey: true })
    await flow.selectedNodeIds.should.deep.equal(['a', 'b'])
    await flow.clickPane({ x: 500, y: 280 })
    await flow.selectedNodeIds.should.deep.equal([])
    await flow.boxSelect({ x: 200, y: 10 }, { x: 360, y: 240 })
    await flow.selectedNodeIds.should.deep.equal(['b', 'c'])
    // #endregion
    await selected.text.should.equal('Selected: b, c')
    await a11yAuditChecked()
  })

  test('a drag snaps to the grid, and a helper line snaps to the side of another node', async function () {
    await render(<template><SelectionDrag /></template>)
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    // #region helper-lines
    const c = await flow.nodeWithId('c')
    await c.dragBy(-197, 40, { release: false })
    await flow.helperLines.should.deep.equal({ vertical: 0, horizontal: null })
    await flow.releasePointer()
    await c.position.should.deep.equal({ x: 0, y: 200 })
    // #endregion
    const b = await flow.nodeWithId('b')
    await b.dragBy(33, 0)
    await b.position.should.deep.equal({ x: 230, y: 0 })
  })

  test('Escape during a drag puts the node back', async function () {
    await render(<template><SelectionDrag /></template>)
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    const a = await flow.nodeWithId('a')
    await a.dragBy(60, 40, { release: false })
    await flow.press('Escape')
    await flow.releasePointer()
    await a.position.should.deep.equal({ x: 0, y: 0 })
  })
})
