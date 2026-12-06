// `@fitView` in a narrow pane. The fit zooms out, so the culler renders more nodes. The fit must
// not run in the ResizeObserver callback of the measure: the new nodes then have no measure in
// that loop, and the browser reports "ResizeObserver loop completed with undelivered
// notifications" (a global error in a test, and an error event on a phone).
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { Flow, type Node } from '@spline-ts/ember'
import { FlowHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from '../helpers/a11y-audit-checked'

const nodes: Node[] = Array.from({ length: 6 }, (_, i) => ({
  id: `n${i}`,
  position: { x: i * 220, y: (i % 2) * 120 },
  data: { label: `Node ${i}` },
}))
const edges = nodes.slice(1).map((node, i) => ({
  id: `e${i}`,
  source: `n${i}`,
  target: node.id,
}))

module('Ember | Flow fitView', function (hooks) {
  setupRenderingTest(hooks)

  test('a fit in a narrow pane renders each node, with no ResizeObserver loop', async function () {
    await render(
      <template>
        <div style="width: 360px; height: 400px; background: #fff; color: #1a192b">
          <Flow @nodes={{nodes}} @edges={{edges}} @fitView={{true}} />
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.zoom.should.be.below(1)
    await flow.nodeCount.should.equal(6)
    await flow.nodeInset.should.be.above(-1)
    await new Promise(resolve => setTimeout(resolve, 300))
    await a11yAuditChecked()
  })
})
