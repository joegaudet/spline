# Quick start

This page makes a flow with three nodes. You can drag the nodes, pan the pane and zoom.

<Example @name="start-quick-start" @title="Three nodes" />

## 1. Make the nodes and the edges

A node has an `id`, a `position` in flow units and `data`. The built-in node types are
`default`, `input` and `output`. A node with no type is a `default` node. The built-in nodes
show `data.label`.

An edge has an `id`, a `source` node and a `target` node.

## 2. Apply the changes

Flow is controlled. It does not change `@nodes`. When the user drags a node, Flow calls
`@onNodesChange` with a list of changes. Give the changes to `updateNodes`, and keep the new
list:

```ts
@tracked nodes: Node[] = [
  { id: 'start', type: 'input', position: { x: 0, y: 0 }, data: { label: 'Start' } },
  { id: 'work', position: { x: 0, y: 100 }, data: { label: 'Do the work' } },
  { id: 'done', type: 'output', position: { x: 0, y: 200 }, data: { label: 'Done' } },
]

edges: Edge[] = [
  { id: 'start-work', source: 'start', target: 'work' },
  { id: 'work-done', source: 'work', target: 'done' },
]

onNodesChange = (changes: NodeChange<Node>[]) => {
  this.nodes = updateNodes(this.nodes, changes)
}
```

`updateNodes` returns a new array. It keeps each node that did not change, so only the changed
nodes render again.

## 3. Render the flow

Flow fills its parent. Give the parent a height:

```gts
<template>
  <div style='height: 320px'>
    <Flow @nodes={{this.nodes}} @edges={{this.edges}} @onNodesChange={{this.onNodesChange}} />
  </div>
</template>
```

## 4. Test it

`@spline-ts/test-support` has a harness for each component. A test reads the flow through
`FlowHarness`, and drags a node through `NodeHarness`:

```ts
const flow = new FlowHarness(ember())
await flow.state.should.equal('ready')
await flow.nodeTexts.should.deep.equal(['Start', 'Do the work', 'Done'])
await flow.edgeEnds('work-done').should.deep.equal({
  source: 'work:source',
  target: 'done:target',
})
const work = await flow.nodeWithId('work')
await work.dragBy(80, 0)
await work.position.should.deep.equal({ x: 80, y: 100 })
```

## Next steps

- Read [Static nodes](../concepts/static-nodes.md) to learn how Spline keeps a large flow fast.
- Read [The controlled flow](../concepts/controlled-flow.md) for the changes and the edges.
- Build an editor in the [tutorial](../tutorial/index.md).
