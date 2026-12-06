// WI-7 of the plan (FR-10): below the LOD threshold, the WebGL layer draws the nodes as boxes and
// the edges as lines, and the node layer keeps only the pinned nodes. Above it, the nodes in the
// view mount as DOM. Headless Chrome of the gate has no WebGL2: the layer uses the 2D canvas
// renderer of @spline-ts/webgl there, with the same data.
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { ember } from '@harnessed-ts/ember'
import { Flow, type Edge, type Node } from '@spline-ts/ember'
import { FlowHarness } from '@spline-ts/test-support'
import { a11yAuditChecked } from '../helpers/a11y-audit-checked'

/** A grid of `count` nodes, 200 by 80 flow units apart, with an edge to the next node. */
function grid(count: number, selected?: string, columns = 250) {
  const nodes: Node[] = []
  const edges: Edge[] = []
  for (let i = 0; i < count; i++) {
    nodes.push({
      id: `n${i}`,
      position: { x: (i % columns) * 200, y: Math.floor(i / columns) * 80 },
      data: { label: `Node ${i}` },
      width: 150,
      height: 40,
      selected: `n${i}` === selected,
    })
    if (i > 0) edges.push({ id: `e${i}`, source: `n${i - 1}`, target: `n${i}` })
  }
  return { nodes, edges }
}

module('Ember | Flow level of detail', function (hooks) {
  setupRenderingTest(hooks)

  test('FR-10: below the threshold, the node layer has only the pinned nodes, and the canvas draws all 50,000', async function () {
    const { nodes, edges } = grid(50_000, 'n3')
    const far = { x: 0, y: 0, zoom: 0.02 }
    await render(
      <template>
        <div style="width: 800px; height: 500px">
          <Flow @nodes={{nodes}} @edges={{edges}} @defaultViewport={{far}} @lodThreshold={{0.3}} />
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.lodState.should.equal('on')
    await flow.nodeIds.should.deep.equal(['n3'])
    await flow.edgeIds.should.deep.equal([])
    await flow.lodBoxes.should.equal(50_000)
    await flow.lodEdges.should.equal(49_999)
    // Zoom in above the threshold: the nodes in the view mount as DOM, and the others do not.
    await flow.wheel(-2000, { x: 0, y: 0 })
    await flow.zoom().should.be.above(0.3)
    await flow.lodState.should.equal('off')
    await flow.nodeCount().should.be.above(0)
    await flow.nodeCount().should.be.below(200)
  })

  test('NFR-6: a flow of 200 nodes does not load the layer', async function () {
    const { nodes, edges } = grid(200, undefined, 20)
    const far = { x: 0, y: 0, zoom: 0.1 }
    await render(
      <template>
        <div style="width: 800px; height: 500px">
          <Flow @nodes={{nodes}} @edges={{edges}} @defaultViewport={{far}} />
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.lodState.should.equal('off')
    await flow.nodeCount.should.equal(200)
    await a11yAuditChecked()
  })
})
