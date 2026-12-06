import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { testId } from '@harnessed-ts/core'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness, PaletteHarness, SplineHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import PaletteExample from 'docs-app/examples/components-palette'

module('Example | components-palette', function (hooks) {
  setupRenderingTest(hooks)

  test('an item drops a new node, with the mouse, a finger or the keyboard', async function () {
    await render(<template><PaletteExample /></template>)
    const flow = new FlowHarness(ember())
    const count = SplineHarness.at(ember(), testId('count'))
    await flow.state.should.equal('ready')
    // #region palette-test
    const palette = new PaletteHarness(ember())
    await palette.labels.should.deep.equal(['Start', 'Step', 'End'])
    await palette.dragItemTo('Step', await flow.panePoint({ x: 400, y: 120 }))
    await count.text.should.equal('Nodes: 2')
    await palette.dragItemTo('End', await flow.panePoint({ x: 400, y: 240 }), {
      pointerType: 'touch',
    })
    await count.text.should.equal('Nodes: 3')
    await palette.activate('Start')
    await count.text.should.equal('Nodes: 4')
    // #endregion
    await a11yAuditChecked()
  })
})
