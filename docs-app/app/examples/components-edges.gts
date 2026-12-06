import type { TOC } from '@ember/component/template-only'
import { Flow, BaseEdge, type Edge, type EdgeProps, type Node } from '@spline-ts/ember'
import { Position, getStraightPath } from '@spline-ts/core'

// #region custom-edge
const pathOf = (sourceX: number, sourceY: number, targetX: number, targetY: number) =>
  getStraightPath({ sourceX, sourceY, targetX, targetY })[0]

const DashedEdge: TOC<{ Element: Element; Args: EdgeProps }> = <template>
  <BaseEdge
    @path={{pathOf @sourceX @sourceY @targetX @targetY}}
    stroke-dasharray='6 4'
    ...attributes
  />
</template>

const edgeTypes = { dashed: DashedEdge }
// #endregion

const TYPES = ['default', 'straight', 'step', 'smoothstep', 'dashed']
const VIEWPORT = { x: 24, y: 16, zoom: 1 }

const nodes: Node[] = TYPES.flatMap((type, i) => [
  {
    id: `${type}-from`,
    position: { x: 0, y: i * 56 },
    data: { label: type },
    sourcePosition: Position.Right,
    targetPosition: Position.Left,
    width: 110,
    height: 36,
  },
  {
    id: `${type}-to`,
    position: { x: 300, y: i * 56 + 20 },
    data: { label: `to ${type}` },
    sourcePosition: Position.Right,
    targetPosition: Position.Left,
    width: 110,
    height: 36,
  },
])

const edges: Edge[] = TYPES.map(type => ({
  id: type,
  type,
  source: `${type}-from`,
  target: `${type}-to`,
}))

<template>
  <div class='example-flow'>
    <Flow
      @nodes={{nodes}}
      @edges={{edges}}
      @edgeTypes={{edgeTypes}}
      @defaultViewport={{VIEWPORT}}
      @ariaLabel='Edge types'
    />
  </div>
</template>
