# Level of detail

A large flow at a small zoom has many nodes in the view. Below the LOD threshold, a canvas draws
each node as a box and each edge as a line. Only the pinned nodes stay in the DOM: the selected
nodes, the node with the focus and the nodes of a drag (WI-7, FR-10).

<Example @name="large-lod" @title="5,000 nodes" />

Zoom in with the wheel or the **+** button. Above the threshold, the nodes in the view mount as
DOM nodes, and the canvas goes away.

## Use

`@lodThreshold` is the zoom of the switch:

```gts
<Flow
  @nodes={{nodes}}
  @edges={{edges}}
  @defaultViewport={{FAR}}
  @minZoom={{0.02}}
  @lodThreshold={{0.3}}
  @ariaLabel='5,000 nodes'
/>
```

- The default is `0.25` for a flow of 2,000 nodes or more. A smaller flow has no LOD layer.
- `@lodThreshold={{0}}` turns the layer off.
- The layer loads `@spline-ts/webgl` with `import()` when it turns on for the first time. A flow
  that does not need it does not load it (NFR-6).
- The layer draws with WebGL2. With no WebGL2, it draws on a 2D canvas, with the same data.
- The canvas and the DOM use the same viewport in the same animation frame, so the two layers
  do not show different positions.

The graph of the example:

```ts
/** 5,000 nodes in 50 columns, with an edge to the next node. */
const nodes: Node[] = []
const edges: Edge[] = []
for (let i = 0; i < 5_000; i++) {
  nodes.push({
    id: `n${i}`,
    position: { x: (i % 50) * 200, y: Math.floor(i / 50) * 80 },
    data: { label: `Node ${i}` },
    width: 150,
    height: 40,
  })
  if (i > 0) edges.push({ id: `e${i}`, source: `n${i - 1}`, target: `n${i}` })
}
```

## Culling

Above the threshold, only the nodes and the edges in the view render. An edge to a node out of
the view goes to the handle that the node will have.

## Test it

`FlowHarness.lodState()` gives `on` or `off`. It waits while the layer loads.
`lodBoxes()`, `lodEdges()` and `lodRenderer()` read what the canvas draws:

```ts
await flow.lodState.should.equal('on')
await flow.lodBoxes.should.equal(5_000)
await flow.lodEdges.should.equal(4_999)
await flow.nodeCount.should.equal(0)

await flow.wheel(-3000, { x: 40, y: 40 })
await flow.zoom().should.be.above(0.3)
await flow.lodState.should.equal('off')
await flow.nodeCount().should.be.above(0)
await flow.nodeCount().should.be.below(100)
```
