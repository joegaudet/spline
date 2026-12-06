import { Flow, type Edge, type Node } from '@spline-ts/ember'

// #region grid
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
// #endregion

const FAR = { x: 0, y: 0, zoom: 0.05 }

<template>
  <div class='example-flow'>
    <Flow
      @nodes={{nodes}}
      @edges={{edges}}
      @defaultViewport={{FAR}}
      @minZoom={{0.02}}
      @lodThreshold={{0.3}}
      @ariaLabel='5,000 nodes'
      as |flow|
    >
      <flow.Controls />
    </Flow>
  </div>
</template>
