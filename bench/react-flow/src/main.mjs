// The React Flow 13 side of the bench. Each scenario has the name and the graph of the Spline
// page (bench/fixtures/graph.mjs). React Flow gets its fast settings for large graphs:
// uncontrolled nodes and `onlyRenderVisibleElements`, the culling that Spline does by default.
import { createElement as h } from 'react'
import { createRoot } from 'react-dom/client'
import { ReactFlow, ReactFlowProvider } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { SCENARIOS, dragPath, makeGraph, viewportAt } from '../../fixtures/graph.mjs'

const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
const root = createRoot(document.getElementById('flow'))
let flow = null

/** Renders a flow of `count` nodes at `zoom`, and waits until its nodes are on the page. */
async function mount(count, zoom = 1) {
  const { nodes, edges } = makeGraph(count)
  let ready
  const initialized = new Promise(resolve => (ready = resolve))
  root.render(
    h(
      ReactFlowProvider,
      null,
      h(ReactFlow, {
        defaultNodes: nodes,
        defaultEdges: edges,
        defaultViewport: { x: 0, y: 0, zoom },
        minZoom: 0.1,
        onlyRenderVisibleElements: true,
        onInit: instance => ready(instance),
      }),
    ),
  )
  flow = await initialized
  while (!document.querySelector('.react-flow__node')) await frame()
  await frame()
  await frame()
}

function mouse(type, target, point) {
  target.dispatchEvent(
    new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      view: window,
      clientX: point.x,
      clientY: point.y,
      button: 0,
      buttons: type === 'mouseup' ? 0 : 1,
    }),
  )
}

/** Drags the first node through the path of the scenario, one move in each frame. */
async function drag(frames) {
  const node = document.querySelector('.react-flow__node[data-id="n0"]')
  const before = node.style.transform
  const box = node.getBoundingClientRect()
  const path = dragPath({ x: box.x + box.width / 2, y: box.y + box.height / 2 }, frames)
  mouse('mousedown', node, path[0])
  for (const point of path.slice(1)) {
    mouse('mousemove', document, point)
    await frame()
  }
  mouse('mouseup', document, path.at(-1))
  await frame()
  if (node.style.transform === before) throw new Error('drag-5k: the node did not move')
}

async function run(name) {
  const scenario = SCENARIOS[name]
  if (scenario.kind === 'mount') return mount(scenario.nodes, scenario.zoom)
  if (scenario.kind === 'drag') return drag(scenario.frames)
  for (let i = 1; i <= scenario.frames; i++) {
    flow.setViewport(viewportAt(scenario.kind, i, scenario.frames))
    await frame()
  }
}

async function prepare(name) {
  const scenario = SCENARIOS[name]
  if (scenario.kind !== 'mount') await mount(scenario.nodes)
}

window.__splineBench = { scenarios: Object.keys(SCENARIOS), run, prepare }
