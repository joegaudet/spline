import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SCENARIOS, dragPath, makeGraph, viewportAt } from './graph.mjs'

test('the graph of a scenario has its node count, unique ids, and edges between its nodes', () => {
  const { nodes, edges } = makeGraph(5_000)
  assert.equal(nodes.length, 5_000)
  const ids = new Set(nodes.map(node => node.id))
  assert.equal(ids.size, nodes.length)
  assert.equal(new Set(edges.map(edge => edge.id)).size, edges.length)
  for (const edge of edges) assert.ok(ids.has(edge.source) && ids.has(edge.target), edge.id)
  const perNode = edges.length / nodes.length
  assert.ok(perNode > 1.05 && perNode < 1.4, `${perNode} edges for each node`)
})

test('the graph is the same on each call, and another seed gives another graph', () => {
  assert.deepEqual(makeGraph(300), makeGraph(300))
  assert.notDeepEqual(makeGraph(300).edges, makeGraph(300, 8).edges)
})

test('each scenario has a size, and the moves start where the page starts', () => {
  for (const [name, scenario] of Object.entries(SCENARIOS)) {
    assert.ok(scenario.nodes >= 1_000, name)
    if (scenario.kind !== 'mount') assert.ok(scenario.frames > 0, name)
  }
  assert.deepEqual(viewportAt('pan', 0, 60), { x: -0, y: -0, zoom: 1 })
  assert.equal(viewportAt('zoom', 60, 60).zoom.toFixed(2), '0.30')
  const path = dragPath({ x: 10, y: 20 }, 60)
  assert.equal(path.length, 61)
  assert.deepEqual(path[0], { x: 10, y: 20 })
})
