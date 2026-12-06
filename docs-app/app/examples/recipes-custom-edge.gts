import type { TOC } from '@ember/component/template-only'
import { Flow, BaseEdge, type Edge, type EdgeProps, type Node } from '@spline-ts/ember'
import { Position, getBezierPath } from '@spline-ts/core'

// #region label-edge
type PriceEdge = Edge<{ price: string }, 'price'>

/** The path, and the middle of the path for the label. */
const geometry = (
  sourceX: number,
  sourceY: number,
  sourcePosition: Position,
  targetX: number,
  targetY: number,
  targetPosition: Position,
) => {
  const [path, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  })
  return { path, labelX, labelY }
}

const PriceEdgeComponent: TOC<{ Element: Element; Args: EdgeProps<PriceEdge> }> = <template>
  {{#let (geometry @sourceX @sourceY @sourcePosition @targetX @targetY @targetPosition) as |geo|}}
    <BaseEdge @path={{geo.path}} ...attributes />
    <g class='price-label' transform='translate({{geo.labelX}} {{geo.labelY}})'>
      <rect x='-28' y='-11' width='56' height='22' rx='4' fill='#fff' stroke='#1a192b' />
      <text text-anchor='middle' dominant-baseline='central' fill='#1a192b'>{{@data.price}}</text>
    </g>
  {{/let}}
</template>

const edgeTypes = { price: PriceEdgeComponent }
// #endregion

const node = (id: string, label: string, x: number, y: number): Node => ({
  id,
  position: { x, y },
  data: { label },
  sourcePosition: Position.Right,
  targetPosition: Position.Left,
})

const nodes: Node[] = [
  node('farm', 'Farm', 0, 100),
  node('mill', 'Mill', 300, 0),
  node('bakery', 'Bakery', 300, 200),
]

const edges: PriceEdge[] = [
  { id: 'farm-mill', type: 'price', source: 'farm', target: 'mill', data: { price: '$120' } },
  { id: 'farm-bakery', type: 'price', source: 'farm', target: 'bakery', data: { price: '$80' } },
]

const VIEWPORT = { x: 24, y: 40, zoom: 1 }

<template>
  <div class='example-flow'>
    <Flow
      @nodes={{nodes}}
      @edges={{edges}}
      @edgeTypes={{edgeTypes}}
      @defaultViewport={{VIEWPORT}}
      @ariaLabel='Prices'
    />
  </div>
</template>
