// WI-17 of the plan: the parts of Flow. Background, Controls and MiniMap come from the block of
// Flow (`flow.Background`), with the flow bound. FR-3: the fit button of Controls shows all nodes.
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { hash } from '@ember/helper'
import { tracked } from '@glimmer/tracking'
import type { TOC } from '@ember/component/template-only'
import { ember } from '@harnessed-ts/ember'
import { Flow, Handle, type Node, type NodeProps } from '@spline-ts/ember'
import { updateNodes, type NodeChange } from '@spline-ts/core'
import {
  BackgroundHarness,
  ControlsHarness,
  ElementProbe,
  FlowHarness,
  MiniMapHarness,
  watch,
} from '@spline-ts/test-support'
import { a11yAuditChecked } from '../helpers/a11y-audit-checked'

type TaskNode = Node<{ label: string }, 'task'>

const TaskNodeComponent: TOC<{ Args: NodeProps<TaskNode> }> = <template>
  <Handle @type="target" @position="left" />
  <span style="background: #fff; color: #1a192b">{{@node.data.label}}</span>
  <Handle @type="source" @position="right" />
</template>

const nodeTypes = { task: TaskNodeComponent }

const task = (id: string, x: number, y: number): TaskNode => ({
  id,
  type: 'task',
  position: { x, y },
  data: { label: `Task ${id.toUpperCase()}` },
  width: 96,
  height: 32,
})

/** Three nodes in an 800 by 400 pane: b and c are out of the view. */
const spread = () => [task('a', 20, 20), task('b', 1400, 0), task('c', 1400, 700)]
const near = () => [task('a', 0, 0), task('b', 200, 0), task('c', 200, 160)]

/** The app of a test: it applies each change, and keeps the position changes. */
class App {
  @tracked nodes: TaskNode[]
  positions: { id: string; x: number; y: number }[] = []

  constructor(nodes: TaskNode[]) {
    this.nodes = nodes
  }

  onNodesChange = (changes: NodeChange<TaskNode>[]) => {
    for (const change of changes) {
      if (change.type === 'position' && change.position && !change.dragging)
        this.positions.push({ id: change.id, ...change.position })
    }
    this.nodes = updateNodes(this.nodes, changes)
  }
}

module('Ember | Flow parts', function (hooks) {
  setupRenderingTest(hooks)

  test('FR-3: the fit button of Controls puts each node inside the pane, with the padding of @fitViewOptions', async function () {
    const app = new App(spread())
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow
            @nodes={{app.nodes}}
            @nodeTypes={{nodeTypes}}
            @onNodesChange={{app.onNodesChange}}
            as |flow|
          >
            <flow.Controls @fitViewOptions={{hash padding="40px"}} />
          </Flow>
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    const controls = new ControlsHarness(ember())
    await flow.state.should.equal('ready')
    await flow.nodeCount.should.equal(1)
    await controls.fitView()
    await flow.nodeCount.should.equal(3)
    await flow.nodeInset.should.be.above(39)
    await flow.nodeInset.should.be.below(41)
    await a11yAuditChecked()
  })

  test('the zoom buttons zoom in and out, and stop at @maxZoom and @minZoom', async function () {
    const app = new App(near())
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow
            @nodes={{app.nodes}}
            @nodeTypes={{nodeTypes}}
            @minZoom={{0.5}}
            @maxZoom={{1.5}}
            as |flow|
          >
            <flow.Controls />
          </Flow>
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    const controls = new ControlsHarness(ember())
    await flow.state.should.equal('ready')
    await controls.position.should.equal('bottom-left')
    await controls.labels.should.deep.equal(['Zoom in', 'Zoom out', 'Fit view', 'Lock'])
    await controls.zoomIn()
    await flow.zoom.should.equal(1.2)
    await controls.isZoomInDisabled.should.equal(false)
    await controls.zoomIn()
    await controls.zoomIn()
    await flow.zoom.should.equal(1.5)
    await controls.isZoomInDisabled.should.equal(true)
    for (let i = 0; i < 7; i++) await controls.zoomOut()
    await flow.zoom.should.equal(0.5)
    await controls.isZoomOutDisabled.should.equal(true)
    await controls.isZoomInDisabled.should.equal(false)
    await a11yAuditChecked()
  })

  test('NFR-8: a tap with a finger on a control zooms', async function () {
    const app = new App(near())
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow @nodes={{app.nodes}} @nodeTypes={{nodeTypes}} as |flow|>
            <flow.Controls @position="top-right" />
          </Flow>
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    const controls = new ControlsHarness(ember())
    await flow.state.should.equal('ready')
    await controls.position.should.equal('top-right')
    await controls.zoomIn({ pointerType: 'touch' })
    await flow.zoom.should.equal(1.2)
    await controls.zoomOut({ pointerType: 'touch' })
    await flow.zoom.should.equal(1)
    await flow.viewportX.should.equal(0)
    await a11yAuditChecked()
  })

  test('the lock button stops a drag, and a second press lets the user drag again', async function () {
    const app = new App(near())
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow
            @nodes={{app.nodes}}
            @nodeTypes={{nodeTypes}}
            @onNodesChange={{app.onNodesChange}}
            as |flow|
          >
            <flow.Controls @showZoom={{false}} @showFitView={{false}} />
          </Flow>
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    const controls = new ControlsHarness(ember())
    await flow.state.should.equal('ready')
    await controls.labels.should.deep.equal(['Lock'])
    await controls.isLocked.should.equal(false)
    await controls.toggleLock()
    await controls.isLocked.should.equal(true)
    await (await flow.nodeWithId('b')).dragBy(60, 40)
    await (await flow.nodeWithId('b')).position.should.deep.equal({ x: 200, y: 0 })
    await watch(ember(), () => app.positions).value.should.deep.equal([])
    await controls.toggleLock()
    await controls.isLocked.should.equal(false)
    await (await flow.nodeWithId('b')).dragBy(60, 40)
    await watch(ember(), () => app.positions).value.should.deep.equal([{ id: 'b', x: 260, y: 40 }])
    await a11yAuditChecked()
  })

  test('the minimap shows all nodes, and its viewport rect moves with a pan', async function () {
    const app = new App(spread())
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow @nodes={{app.nodes}} @nodeTypes={{nodeTypes}} as |flow|>
            <flow.MiniMap />
          </Flow>
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    const minimap = new MiniMapHarness(ember())
    await flow.state.should.equal('ready')
    await flow.nodeCount.should.equal(1)
    await minimap.nodeCount.should.equal(3)
    await minimap.label.should.equal('Mini map')
    await minimap.position.should.equal('bottom-right')
    await minimap.viewportRect.should.deep.equal({ x: 0, y: 0, width: 800, height: 400 })
    await flow.panBy(-100, -50, { from: { x: 400, y: 300 } })
    await minimap.viewportX.should.be.above(20)
    await minimap.viewportY.should.be.above(10)
    await a11yAuditChecked()
  })

  test('a drag on the minimap pans the flow, with a mouse and with a finger', async function () {
    const app = new App(near())
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow @nodes={{app.nodes}} @nodeTypes={{nodeTypes}} @maxZoom={{1.2}} as |flow|>
            <flow.MiniMap @pannable={{true}} @zoomable={{true}} />
          </Flow>
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    const minimap = new MiniMapHarness(ember())
    await flow.state.should.equal('ready')
    await minimap.dragBy(20, 0)
    await flow.viewportX.should.be.below(-50)
    await flow.viewportY.should.equal(0)
    await minimap.dragBy(0, 20, { pointerType: 'touch' })
    await flow.viewportY.should.be.below(-50)
    await minimap.wheel(-200)
    await flow.zoom.should.equal(1.2)
    await a11yAuditChecked()
  })

  test('the background pattern follows the pan and the zoom', async function () {
    const app = new App(near())
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow @nodes={{app.nodes}} @nodeTypes={{nodeTypes}} as |flow|>
            <flow.Background @variant="lines" @gap={{25}} />
          </Flow>
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    const background = new BackgroundHarness(ember())
    await flow.state.should.equal('ready')
    await background.variant.should.equal('lines')
    await background.patternOffset.should.deep.equal({ x: 0, y: 0 })
    await background.gap.should.equal(25)
    await flow.panBy(40, 0, { from: { x: 600, y: 300 } })
    const x = await flow.viewportX()
    await flow.viewportX.should.be.above(10)
    await background.patternX.should.equal(x % 25)
    await flow.wheel(-200)
    const zoom = await flow.zoom()
    await flow.zoom.should.be.above(1)
    await background.gap.should.equal(25 * zoom)
    await a11yAuditChecked()
  })

  test('FR-2: the parts add no listener to a node element', async function () {
    const app = new App(near())
    const probe = new ElementProbe().install()
    try {
      await render(
        <template>
          <div style="width: 800px; height: 400px">
            <Flow @nodes={{app.nodes}} @nodeTypes={{nodeTypes}} as |flow|>
              <flow.Background />
              <flow.Controls />
              <flow.MiniMap />
            </Flow>
          </div>
        </template>,
      )
      const flow = new FlowHarness(ember())
      await flow.state.should.equal('ready')
      await new MiniMapHarness(ember()).nodeCount.should.equal(3)
      await flow.nodeListeners(probe).should.equal(0)
      await flow.paneListenerDuplicates(probe).should.deep.equal([])
    } finally {
      probe.uninstall()
    }
    await a11yAuditChecked()
  })
})
