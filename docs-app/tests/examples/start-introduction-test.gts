import { module, test } from 'qunit'
import { setupRenderingTest } from 'docs-app/tests/helpers'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { ControlsHarness, FlowHarness, MiniMapHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from 'docs-app/tests/helpers/a11y-audit-checked'
import Introduction from 'docs-app/examples/start-introduction'

module('Example | start-introduction', function (hooks) {
  setupRenderingTest(hooks)

  test('shows the pipeline with its background, controls and minimap', async function () {
    await render(<template><Introduction /></template>)
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.nodeTexts.should.deep.equal([
      'New order',
      'Take payment',
      'Check stock',
      'Pack',
      'Ship',
    ])
    await flow.edgeEnds('pack-ship').should.deep.equal({
      source: 'pack:source',
      target: 'ship:target',
    })
    await new ControlsHarness(ember()).labels.should.deep.equal([
      'Zoom in',
      'Zoom out',
      'Fit view',
      'Lock',
    ])
    await new MiniMapHarness(ember()).nodeCount.should.equal(5)
    await a11yAuditChecked()
  })
})
