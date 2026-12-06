// WI-13 of the plan: a new layout moves the nodes in an animation, and the user can undo it
// (FR-8). The layout engines run in @spline-ts/layout; Flow animates the result.
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { tracked } from '@glimmer/tracking'
import { ember } from '@harnessed-ts/ember'
import { Flow, type Edge, type FlowApi, type Node } from '@spline-ts/ember'
import { updateEdges, updateNodes, type EdgeChange, type NodeChange } from '@spline-ts/core'
import { layout } from '@spline-ts/layout'
import { dag } from '@spline-ts/layout/dag'
import { FlowHarness, watch } from '@spline-ts/test-support'
import { a11yAuditChecked } from '../helpers/a11y-audit-checked'

class App {
  @tracked nodes: Node[] = ['a', 'b', 'c', 'd'].map((id, i) => ({
    id,
    position: { x: i * 10, y: i * 10 },
    data: { label: `Step ${id.toUpperCase()}` },
    width: 120,
    height: 36,
  }))
  @tracked edges: Edge[] = [
    { id: 'ab', source: 'a', target: 'b' },
    { id: 'ac', source: 'a', target: 'c' },
    { id: 'cd', source: 'c', target: 'd' },
  ]
  api: FlowApi | null = null
  calls = 0
  onNodesChange = (changes: NodeChange<Node>[]) => {
    if (changes.some(change => change.type === 'position')) this.calls++
    this.nodes = updateNodes(this.nodes, changes)
  }
  onEdgesChange = (changes: EdgeChange<Edge>[]) => (this.edges = updateEdges(this.edges, changes))
  keep = (api: FlowApi) => {
    this.api = api
  }
  overlaps = () => {
    const boxes = this.nodes.map(n => ({ ...n.position, w: n.width ?? 0, h: n.height ?? 0 }))
    return boxes.some((a, i) =>
      boxes.some(
        (b, j) => j > i && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h,
      ),
    )
  }
}

module('Ember | Flow layout', function (hooks) {
  setupRenderingTest(hooks)

  test('FR-8: applyLayout moves the nodes to the layout in an animation, in one step of the history', async function () {
    const app = new App()
    await render(
      <template>
        <div style="width: 800px; height: 500px">
          <Flow
            @nodes={{app.nodes}}
            @edges={{app.edges}}
            @onNodesChange={{app.onNodesChange}}
            @onEdgesChange={{app.onEdgesChange}}
            as |flow|
          >{{app.keep flow}}</Flow>
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await watch(ember(), app.overlaps).value.should.equal(true)
    const result = await layout(app.nodes, app.edges, { engine: dag, direction: 'RIGHT' })
    await app.api!.applyLayout(result, { duration: 80 })
    await watch(ember(), app.overlaps).value.should.equal(false)
    await watch(ember(), () => app.calls).value.should.equal(1)
    await flow.edgeEnds('cd').should.deep.equal({ source: 'c:source', target: 'd:target' })
    await app.api!.undo()
    await watch(ember(), app.overlaps).value.should.equal(true)
    await a11yAuditChecked()
  })
})
