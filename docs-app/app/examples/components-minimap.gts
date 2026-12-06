import { Flow, type Node } from '@spline-ts/ember'

/** 24 nodes in a grid of 1,200 by 600 flow units: most of them are out of the view. */
const nodes: Node[] = Array.from({ length: 24 }, (_, i) => ({
  id: `n${i}`,
  type: i % 6 === 0 ? 'input' : 'default',
  position: { x: (i % 6) * 220, y: Math.floor(i / 6) * 160 },
  data: { label: `Node ${i + 1}` },
}))

// #region node-color
const nodeColor = (node: Node) => (node.type === 'input' ? '#be185d' : '#64748b')
// #endregion

<template>
  <div class='example-flow'>
    <Flow @nodes={{nodes}} @ariaLabel='Minimap' as |flow|>
      <flow.MiniMap
        @pannable={{true}}
        @zoomable={{true}}
        @nodeColor={{nodeColor}}
        @width={{160}}
        @height={{100}}
      />
    </Flow>
  </div>
</template>
