// WI-5, WI-6, WI-8 and WI-9 of the plan, with touch (ADR-0001, NFR-8): the pane controller, pan
// and zoom, the engaged tier, the pinned nodes, selection, the drag and the connections.
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render } from '@ember/test-helpers'
import { tracked } from '@glimmer/tracking'
import type { TOC } from '@ember/component/template-only'
import { ember } from '@harnessed-ts/ember'
import { Flow, Handle, type Edge, type Node, type NodeProps } from '@spline-ts/ember'
import {
  addEdge,
  updateEdges,
  updateNodes,
  type Connection,
  type EdgeChange,
  type NodeChange,
} from '@spline-ts/core'
import { ElementProbe, FlowHarness, watch } from '@spline-ts/test-support'
import { a11yAuditChecked } from '../helpers/a11y-audit-checked'

type TaskNode = Node<{ label: string }, 'task'>

const TaskNodeComponent: TOC<{ Args: NodeProps<TaskNode> }> = <template>
  <Handle @type="target" @position="left" />
  <span style="background: #fff; color: #1a192b">{{@node.data.label}}</span>
  <Handle @type="source" @position="right" />
</template>

const nodeTypes = { task: TaskNodeComponent }

const task = (id: string, x: number, y: number, selected = false): TaskNode => ({
  id,
  type: 'task',
  position: { x, y },
  data: { label: `Task ${id.toUpperCase()}` },
  width: 96,
  height: 32,
  selected,
})

/** The app of a test: it applies each change, and keeps the calls for the checks. */
class App {
  @tracked nodes: TaskNode[]
  @tracked edges: Edge[]
  nodeCalls: NodeChange<TaskNode>[][] = []
  edgeCalls: EdgeChange[][] = []
  connections: Connection[] = []
  reconnections: { edge: string; connection: Connection }[] = []

  constructor(nodes: TaskNode[], edges: Edge[] = []) {
    this.nodes = nodes
    this.edges = edges
  }

  onNodesChange = (changes: NodeChange<TaskNode>[]) => {
    this.nodeCalls.push(changes)
    this.nodes = updateNodes(this.nodes, changes)
  }

  onEdgesChange = (changes: EdgeChange[]) => {
    this.edgeCalls.push(changes)
    this.edges = updateEdges(this.edges, changes)
  }

  onConnect = (connection: Connection) => {
    this.connections.push(connection)
    this.edges = addEdge(connection, this.edges)
  }

  onReconnect = (edge: Edge, connection: Connection) => {
    this.reconnections.push({ edge: edge.id, connection })
  }

  /** The position changes of each call, without the dimension and selection changes. */
  positionCalls(): { id: string; x: number; y: number }[][] {
    return this.nodeCalls
      .map(changes =>
        changes.flatMap(change =>
          change.type === 'position' && change.position && !change.dragging
            ? [{ id: change.id, x: change.position.x, y: change.position.y }]
            : [],
        ),
      )
      .filter(calls => calls.length > 0)
  }
}

const threeNodes = () => [task('a', 0, 0), task('b', 200, 0), task('c', 200, 160)]

module('Ember | Flow interaction', function (hooks) {
  setupRenderingTest(hooks)

  test('FR-2: the pane has one listener for each event type, and the nodes have none', async function () {
    const app = new App(threeNodes())
    const probe = new ElementProbe().install()
    try {
      await render(
        <template>
          <div style="width: 800px; height: 400px">
            <Flow
              @nodes={{app.nodes}}
              @nodeTypes={{nodeTypes}}
              @onNodesChange={{app.onNodesChange}}
            />
          </div>
        </template>,
      )
      const flow = new FlowHarness(ember())
      await flow.state.should.equal('ready')
      await (await flow.nodeWithId('a')).hover()
      await (await flow.nodeWithId('b')).click()
      await flow.paneListenerDuplicates(probe).should.deep.equal([])
      await flow.paneListenerTypes(probe).should.include('pointerdown')
      await flow.paneListenerTypes(probe).should.include('pointerover')
      await flow.paneListenerTypes(probe).should.include('focusin')
      await flow.paneListenerTypes(probe).should.include('keydown')
      await flow.nodeListeners(probe).should.equal(0)
    } finally {
      probe.uninstall()
    }
  })

  test('FR-3: a drag on the pane pans, and the wheel zooms', async function () {
    const app = new App(threeNodes())
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow @nodes={{app.nodes}} @nodeTypes={{nodeTypes}} />
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.panBy(100, 40, { from: { x: 600, y: 300 } })
    await flow.viewportX().should.be.above(10)
    await flow.viewportY().should.be.above(5)
    await flow.wheel(-200)
    await flow.zoom().should.be.above(1)
  })

  test('FR-3: a pinch zooms, and the zoom stops at @maxZoom', async function () {
    const app = new App(threeNodes())
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow @nodes={{app.nodes}} @nodeTypes={{nodeTypes}} @maxZoom={{1.5}} />
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.pinch(60, 120)
    await flow.zoom().should.be.above(1)
    await flow.pinch(40, 400)
    await flow.zoom().should.equal(1.5)
  })

  test('NFR-8: one finger on the pane pans', async function () {
    const app = new App(threeNodes())
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow @nodes={{app.nodes}} @nodeTypes={{nodeTypes}} />
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.panBy(-80, 0, { from: { x: 600, y: 300 }, pointerType: 'touch' })
    await flow.viewportX().should.be.below(-10)
  })

  test('WI-5: a node under the pointer is engaged, and it is static again when the pointer leaves', async function () {
    const app = new App(threeNodes())
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow @nodes={{app.nodes}} @nodeTypes={{nodeTypes}} />
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    const a = await flow.nodeWithId('a')
    await a.hover()
    await flow.engagedNodeIds.should.deep.equal(['a'])
    await a.unhover()
    await flow.engagedNodeIds.should.deep.equal([])
  })

  test('FR-4: a click selects a node, Shift adds a node, and a click on the pane clears', async function () {
    const app = new App(threeNodes())
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow
            @nodes={{app.nodes}}
            @nodeTypes={{nodeTypes}}
            @onNodesChange={{app.onNodesChange}}
          />
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await (await flow.nodeWithId('a')).click()
    await flow.selectedNodeIds.should.deep.equal(['a'])
    await (await flow.nodeWithId('b')).click({ shiftKey: true })
    await flow.selectedNodeIds.should.deep.equal(['a', 'b'])
    await (await flow.nodeWithId('c')).click({ pointerType: 'touch' })
    await flow.selectedNodeIds.should.deep.equal(['c'])
    await flow.engagedNodeIds.should.deep.equal(['c'])
    await flow.clickPane({ x: 600, y: 300 })
    await flow.selectedNodeIds.should.deep.equal([])
    await a11yAuditChecked()
  })

  test('FR-4: a drag moves the 3 selected nodes on the grid, with one onNodesChange call', async function () {
    const app = new App([task('a', 0, 0, true), task('b', 160, 0, true), task('c', 160, 160, true)])
    const grid: [number, number] = [16, 16]
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow
            @nodes={{app.nodes}}
            @nodeTypes={{nodeTypes}}
            @onNodesChange={{app.onNodesChange}}
            @snapToGrid={{true}}
            @snapGrid={{grid}}
          />
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await (await flow.nodeWithId('a')).dragBy(50, 0)
    await watch(ember(), () => app.positionCalls()).value.should.deep.equal([
      [
        { id: 'a', x: 48, y: 0 },
        { id: 'b', x: 208, y: 0 },
        { id: 'c', x: 208, y: 160 },
      ],
    ])
    await (await flow.nodeWithId('b')).position.should.deep.equal({ x: 208, y: 0 })
  })

  test('FR-4: Escape during a drag puts the nodes back, with no position change', async function () {
    const app = new App(threeNodes())
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow
            @nodes={{app.nodes}}
            @nodeTypes={{nodeTypes}}
            @onNodesChange={{app.onNodesChange}}
          />
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    const a = await flow.nodeWithId('a')
    await a.dragBy(60, 40, { release: false })
    await a.position.should.deep.equal({ x: 60, y: 40 })
    await flow.press('Escape')
    await a.position.should.deep.equal({ x: 0, y: 0 })
    await flow.releasePointer()
    await a.position.should.deep.equal({ x: 0, y: 0 })
    await watch(ember(), () => app.positionCalls()).value.should.deep.equal([])
  })

  test('NFR-8: a finger drags a node', async function () {
    const app = new App(threeNodes())
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow
            @nodes={{app.nodes}}
            @nodeTypes={{nodeTypes}}
            @onNodesChange={{app.onNodesChange}}
          />
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await (await flow.nodeWithId('c')).dragBy(40, 20, { pointerType: 'touch' })
    await watch(ember(), () => app.positionCalls()).value.should.deep.equal([
      [{ id: 'c', x: 240, y: 180 }],
    ])
    await flow.viewportX().should.equal(0)
  })

  test('NFR-2: a drag renders again only the moved node', async function () {
    const renders = new Map<string, number>()
    const count = (node: TaskNode) => {
      const runs = (renders.get(node.id) ?? 0) + 1
      renders.set(node.id, runs)
      return `${node.id}=${runs}`
    }
    const CountedNode: TOC<{ Args: NodeProps<TaskNode> }> = <template>
      <Handle @type="target" @position="left" />{{count @node}}<Handle
        @type="source"
        @position="right"
      />
    </template>
    const counted = { task: CountedNode }
    const app = new App(threeNodes(), [{ id: 'ab', source: 'a', target: 'b' }])
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow
            @nodes={{app.nodes}}
            @edges={{app.edges}}
            @nodeTypes={{counted}}
            @onNodesChange={{app.onNodesChange}}
          />
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    // Each node renders twice: once, and once when the app applies its measured size.
    await flow.nodeTexts.should.deep.equal(['a=2', 'b=2', 'c=2'])
    await (await flow.nodeWithId('c')).dragBy(30, 30, { steps: 8 })
    // c renders once for its select change and once for its position change: not in each frame.
    await flow.nodeTexts.should.deep.equal(['a=2', 'b=2', 'c=4'])
  })

  test('WI-8: Shift and a drag on the pane draw a selection box; a long press does it with a finger', async function () {
    const app = new App([task('a', 20, 20), task('b', 200, 20), task('c', 200, 160)])
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow
            @nodes={{app.nodes}}
            @nodeTypes={{nodeTypes}}
            @onNodesChange={{app.onNodesChange}}
          />
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.boxSelect({ x: 180, y: 10 }, { x: 320, y: 220 })
    await flow.selectedNodeIds.should.deep.equal(['b', 'c'])
    await flow.hasSelectionBox.should.equal(false)
    await flow.clickPane({ x: 600, y: 300 })
    await flow.boxSelect({ x: 400, y: 390 }, { x: 150, y: 120 }, { pointerType: 'touch' })
    await flow.selectedNodeIds.should.deep.equal(['c'])
    await flow.viewportX().should.equal(0)
  })

  test('WI-8: a drag near the side of another node shows a helper line and snaps to it', async function () {
    const app = new App(threeNodes())
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow
            @nodes={{app.nodes}}
            @nodeTypes={{nodeTypes}}
            @onNodesChange={{app.onNodesChange}}
            @helperLines={{true}}
          />
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    // c is at (200, 160). Move it to x 3 and y 300: its left side is near the left side of a (0).
    await (await flow.nodeWithId('c')).dragBy(-197, 140, { release: false })
    await flow.helperLines.should.deep.equal({ vertical: 0, horizontal: null })
    await flow.releasePointer()
    await flow.helperLines.should.deep.equal({ vertical: null, horizontal: null })
    await watch(ember(), () => app.positionCalls()).value.should.deep.equal([
      [{ id: 'c', x: 0, y: 300 }],
    ])
  })

  test('WI-6: a selected node stays in the DOM when a pan moves it out of the view', async function () {
    const app = new App([task('a', 0, 0, true), task('b', 200, 0)])
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow @nodes={{app.nodes}} @nodeTypes={{nodeTypes}} />
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.panBy(-700, 0, { from: { x: 750, y: 300 } })
    await flow.nodeIds.should.deep.equal(['a'])
  })

  test('FR-5: a drag from a source handle to a target handle connects them', async function () {
    const app = new App(threeNodes())
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow
            @nodes={{app.nodes}}
            @edges={{app.edges}}
            @nodeTypes={{nodeTypes}}
            @onConnect={{app.onConnect}}
          />
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    const source = await (await flow.nodeWithId('a')).handleOf('source')
    const target = await (await flow.nodeWithId('c')).handleOf('target')
    await source.dragTo(target, { release: false })
    await flow.hasConnectionLine.should.equal(true)
    await target.validity.should.equal('valid')
    await flow.releasePointer()
    await flow.hasConnectionLine.should.equal(false)
    await watch(ember(), () => app.connections).value.should.deep.equal([
      { source: 'a', sourceHandle: null, target: 'c', targetHandle: null },
    ])
    await flow.edgeIds.should.deep.equal(['xy-edge__a-c'])
    await flow
      .edgeEnds('xy-edge__a-c')
      .should.deep.equal({ source: 'a:source', target: 'c:target' })
  })

  test('FR-5: a handle that @isValidConnection refuses shows the invalid state, and a drop does not connect', async function () {
    const app = new App(threeNodes())
    const refuseC = (connection: Connection) => connection.target !== 'c'
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow
            @nodes={{app.nodes}}
            @edges={{app.edges}}
            @nodeTypes={{nodeTypes}}
            @onConnect={{app.onConnect}}
            @isValidConnection={{refuseC}}
          />
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    const source = await (await flow.nodeWithId('a')).handleOf('source')
    const target = await (await flow.nodeWithId('c')).handleOf('target')
    await source.dragTo(target, { release: false })
    await target.validity.should.equal('invalid')
    await flow.releasePointer()
    await target.validity.should.equal(null)
    await watch(ember(), () => app.connections).value.should.deep.equal([])
  })

  test('NFR-8: a finger connects two handles', async function () {
    const app = new App(threeNodes())
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow
            @nodes={{app.nodes}}
            @edges={{app.edges}}
            @nodeTypes={{nodeTypes}}
            @onConnect={{app.onConnect}}
          />
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    const source = await (await flow.nodeWithId('a')).handleOf('source')
    const target = await (await flow.nodeWithId('b')).handleOf('target')
    await source.dragTo(target, { pointerType: 'touch' })
    await watch(ember(), () => app.connections).value.should.deep.equal([
      { source: 'a', sourceHandle: null, target: 'b', targetHandle: null },
    ])
  })

  test('FR-5: a click selects an edge, and a drag of its end reconnects it', async function () {
    const app = new App(threeNodes(), [{ id: 'ab', source: 'a', target: 'b' }])
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow
            @nodes={{app.nodes}}
            @edges={{app.edges}}
            @nodeTypes={{nodeTypes}}
            @onEdgesChange={{app.onEdgesChange}}
            @onReconnect={{app.onReconnect}}
          />
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.clickEdge('ab')
    await flow.selectedEdgeIds.should.deep.equal(['ab'])
    const target = await (await flow.nodeWithId('c')).handleOf('target')
    await flow.dragEdgeEnd('ab', 'target', target)
    await watch(ember(), () => app.reconnections).value.should.deep.equal([
      {
        edge: 'ab',
        connection: { source: 'a', sourceHandle: null, target: 'c', targetHandle: null },
      },
    ])
  })
})
