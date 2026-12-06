// FR-1 and FR-2 of the plan (WI-4): Flow renders the nodes, the edges and the handles, and a
// static node has no listener and no modifier.
import { module, test } from 'qunit'
import { setupRenderingTest } from 'ember-qunit'
import { render, rerender } from '@ember/test-helpers'
import { captureRenderTree } from '@ember/debug'
import { tracked } from '@glimmer/tracking'
import type { TOC } from '@ember/component/template-only'
import { ember } from '@harnessed-ts/ember'
import { Flow, Handle, type Edge, type Node, type NodeProps } from '@spline-ts/ember'
import { ElementProbe, FlowHarness } from '@spline-ts/test-support'

type TaskNode = Node<{ label: string }, 'task'>

const TaskNodeComponent: TOC<{ Args: NodeProps<TaskNode> }> = <template>
  <Handle @type="target" @position="left" />
  <span>{{@node.id}}: {{@node.data.label}}</span>
  <Handle @type="source" @position="right" />
</template>

const nodeTypes = { task: TaskNodeComponent }

const task = (id: string, label: string, x: number, y: number): TaskNode => ({
  id,
  type: 'task',
  position: { x, y },
  data: { label },
})

const EDGES: Edge[] = [
  { id: 'e1', source: 'a', target: 'b' },
  { id: 'e2', source: 'a', target: 'c' },
]

class Graph {
  @tracked nodes: TaskNode[] = [
    task('a', 'Alpha', 0, 0),
    task('b', 'Beta', 300, 0),
    task('c', 'Gamma', 300, 150),
  ]
}

/** A grid of `count` nodes of the default type, with an edge to the next node. */
function grid(count: number) {
  const nodes: Node[] = []
  const edges: Edge[] = []
  for (let i = 0; i < count; i++) {
    nodes.push({
      id: `n${i}`,
      position: { x: (i % 40) * 200, y: Math.floor(i / 40) * 80 },
      data: { label: `Node ${i}` },
    })
    if (i > 0) edges.push({ id: `e${i}`, source: `n${i - 1}`, target: `n${i}` })
  }
  return { nodes, edges }
}

module('Ember | Flow', function (hooks) {
  setupRenderingTest(hooks)

  test('FR-1: renders the nodes with their component, and the edges between the handles', async function () {
    const graph = new Graph()
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow @nodes={{graph.nodes}} @edges={{EDGES}} @nodeTypes={{nodeTypes}} />
        </div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.nodeIds.should.deep.equal(['a', 'b', 'c'])
    await flow.nodeTexts.should.deep.equal(['a: Alpha', 'b: Beta', 'c: Gamma'])
    await flow.edgeIds.should.deep.equal(['e1', 'e2'])
    await flow.edgeEnds('e1').should.deep.equal({ source: 'a:source', target: 'b:target' })
    await flow.edgeEnds('e2').should.deep.equal({ source: 'a:source', target: 'c:target' })
  })

  test('moves a node and its edges when @nodes changes', async function () {
    const graph = new Graph()
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow @nodes={{graph.nodes}} @edges={{EDGES}} @nodeTypes={{nodeTypes}} />
        </div>
      </template>,
    )
    graph.nodes = graph.nodes.map(node =>
      node.id === 'c' ? { ...node, position: { x: 400, y: 250 } } : node,
    )
    await rerender()
    const flow = new FlowHarness(ember())
    await (await flow.nodeWithId('c')).position.should.deep.equal({ x: 400, y: 250 })
    await flow.edgeEnds('e2').should.deep.equal({ source: 'a:source', target: 'c:target' })
    await flow.edgeEnds('e1').should.deep.equal({ source: 'a:source', target: 'b:target' })
  })

  test('DEC-8: renders again only the node that changed', async function () {
    // Each node shows how many times its component read `@node`: once for each render.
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
    const graph = new Graph()
    await render(
      <template>
        <div style="width: 800px; height: 400px">
          <Flow @nodes={{graph.nodes}} @edges={{EDGES}} @nodeTypes={{counted}} />
        </div>
      </template>,
    )
    // Two renders for each node: the first one, and the one after the node layer measured it.
    const flow = new FlowHarness(ember())
    await flow.nodeTexts.should.deep.equal(['a=2', 'b=2', 'c=2'])
    graph.nodes = graph.nodes.map(node =>
      node.id === 'c' ? { ...node, position: { x: 400, y: 250 } } : node,
    )
    await rerender()
    await flow.nodeTexts.should.deep.equal(['a=2', 'b=2', 'c=3'])
  })

  test('shows a node of a type with no component as a default node', async function () {
    const nodes: Node[] = [
      { id: 'x', type: 'unknown', position: { x: 0, y: 0 }, data: { label: 'X' } },
    ]
    await render(
      <template>
        <div style="width: 400px; height: 200px"><Flow @nodes={{nodes}} /></div>
      </template>,
    )
    const flow = new FlowHarness(ember())
    await flow.state.should.equal('ready')
    await flow.nodeTexts.should.deep.equal(['X'])
  })

  test('FR-2: the nodes of a 1,000-node flow have 0 listeners and 0 modifiers', async function () {
    const { nodes, edges } = grid(1_000)
    const probe = new ElementProbe().install()
    try {
      await render(
        <template>
          <div style="width: 800px; height: 600px"><Flow @nodes={{nodes}} @edges={{edges}} /></div>
        </template>,
      )
      const flow = new FlowHarness(ember())
      await flow.state.should.equal('ready')
      await flow.nodeCount.should.equal(1_000)
      await flow.nodeListeners(probe).should.equal(0)
      await flow.nodeModifiers(probe, captureRenderTree(this.owner)).should.equal(0)
    } finally {
      probe.uninstall()
    }
  })
})
