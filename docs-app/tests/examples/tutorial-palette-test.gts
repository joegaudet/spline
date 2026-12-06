import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { FlowHarness, PaletteHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import TutorialPalette from 'docs-app/examples/tutorial-palette'

module('Example | tutorial-palette', function (hooks) {
  setupRenderingTest(hooks)

  test('the palette lists the kinds, and a drop adds a node of that kind', async function () {
    await render(<template><TutorialPalette /></template>)
    const flow = new FlowHarness(ember())
    const palette = new PaletteHarness(ember())
    await flow.state.should.equal('ready')
    await palette.labels.should.deep.equal(['Webhook', 'Count words', 'Send email', 'Log number'])
    await palette.dragItemTo('Log number', await flow.panePoint({ x: 400, y: 260 }))
    await flow.nodeCount.should.equal(5)
    const [added] = await flow.node.filter(async node => (await node.id())!.startsWith('log-'))
    await added!.text.should.match(/^Log number/)
    await added!.handleSides.should.deep.equal(['left'])
    await a11yAuditChecked()
  })
})
