// The built-in strings of @spline-ts/ember go through the translator of the app
// (`translator:main`, the msgid contract): msgid's pseudo-locale wraps each name and text.
// An argument still beats the translator.
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { tracked } from '@glimmer/tracking'
import { ember } from '@harnessed-ts/ember'
import { pseudo } from 'msgid'
import { Flow, Palette, messages, type Node } from '@spline-ts/ember'
import { updateNodes, type NodeChange } from '@spline-ts/core'
import {
  ControlsHarness,
  FlowHarness,
  MiniMapHarness,
  PaletteHarness,
} from '@spline-ts/test-support'

type TaskNode = Node<{ label: string }>

// msgid's pseudo-locale: each translated string is `⟦` + accented English + `⟧`.
const translator = pseudo()
const tr = (message: (typeof messages)[keyof typeof messages], values?: Record<string, unknown>) =>
  translator.t(message, values)

class App {
  @tracked nodes: TaskNode[]

  constructor(nodes: TaskNode[]) {
    this.nodes = nodes
  }

  onNodesChange = (changes: NodeChange<TaskNode>[]) => {
    this.nodes = updateNodes(this.nodes, changes)
  }
}

const node = (id: string, x: number, extra: Partial<TaskNode> = {}): TaskNode => ({
  id,
  position: { x, y: 40 },
  data: { label: `Node ${id}` },
  width: 96,
  height: 32,
  ...extra,
})

module('Ember | i18n', function (hooks) {
  setupRenderingTest(hooks)

  hooks.beforeEach(function () {
    this.owner.register('translator:main', translator, { instantiate: false })
  })

  test('a translator changes the names of the pane, Controls, MiniMap, Palette and a group', async function () {
    const app = new App([
      node('a', 0),
      node('g', 200, { type: 'group', data: { label: 'G' }, width: 200, height: 120 }),
    ])
    const items = [{ type: 'default', label: 'Task', data: { label: 'New' } }]
    await render(
      <template>
        <div style="display: flex; width: 900px; height: 400px">
          <Flow @nodes={{app.nodes}} @onNodesChange={{app.onNodesChange}} as |flow|>
            <flow.Controls />
            <flow.MiniMap />
            <Palette @flow={{flow}} @items={{items}} />
          </Flow>
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.label.should.equal(tr(messages.flowLabel))
    await new ControlsHarness(ember()).labels.should.deep.equal([
      tr(messages.controlsZoomIn),
      tr(messages.controlsZoomOut),
      tr(messages.controlsFitView),
      tr(messages.controlsLock),
    ])
    await new MiniMapHarness(ember()).label.should.equal(tr(messages.minimapLabel))
    await new PaletteHarness(ember()).label.should.equal(tr(messages.paletteLabel))
    await (
      await flow.nodeWithId('g')
    ).collapseLabel.should.equal(tr(messages.groupCollapse, { label: 'G' }))
  })

  test('the live region speaks through the translator', async function () {
    const app = new App([node('a', 0)])
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow @nodes={{app.nodes}} @onNodesChange={{app.onNodesChange}} />
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await (await flow.nodeWithId('a')).click()
    await flow.press('Delete')
    await flow.liveText.should.equal(
      tr(messages.liveDeleted, {
        nodes: tr(messages.liveNodeCount, { count: 1 }),
        edges: tr(messages.liveEdgeCount, { count: 0 }),
      }),
    )
  })

  test('an argument beats the translator', async function () {
    const app = new App([node('a', 0)])
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow @nodes={{app.nodes}} @ariaLabel="Plan" as |flow|>
            <flow.MiniMap @ariaLabel="Overview" />
          </Flow>
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.label.should.equal('Plan')
    await new MiniMapHarness(ember()).label.should.equal('Overview')
  })
})
