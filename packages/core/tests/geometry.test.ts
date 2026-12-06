// Spline tests for the ported bounds and rectangle math.
import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import {
  boxToRect,
  getBoundsOfRects,
  getNodesBounds,
  getNodesInside,
  getOverlappingArea,
  rectToBox,
  snapPosition,
  type InternalNodeBase,
  type NodeBase,
} from '@spline-ts/core'

const rect = fc.record({
  x: fc.integer({ min: -1000, max: 1000 }),
  y: fc.integer({ min: -1000, max: 1000 }),
  width: fc.integer({ min: 0, max: 500 }),
  height: fc.integer({ min: 0, max: 500 }),
})

const internal = (
  id: string,
  x: number,
  y: number,
  width = 100,
  height = 50,
): InternalNodeBase => ({
  id,
  data: {},
  position: { x, y },
  measured: { width, height },
  internals: {
    positionAbsolute: { x, y },
    z: 0,
    isParent: false,
    userNode: { id, data: {}, position: { x, y } },
    // A node with no handle bounds is not measured yet, and getNodesInside always keeps it.
    handleBounds: { source: [], target: [] },
  },
})

describe('rectangles', () => {
  it('converts a rect to a box and back', () => {
    fc.assert(
      fc.property(rect, r => {
        expect(boxToRect(rectToBox(r))).toEqual(r)
      }),
    )
  })

  it('makes bounds that hold both rects', () => {
    fc.assert(
      fc.property(rect, rect, (a, b) => {
        const bounds = getBoundsOfRects(a, b)
        for (const r of [a, b]) {
          expect(bounds.x).toBeLessThanOrEqual(r.x)
          expect(bounds.y).toBeLessThanOrEqual(r.y)
          expect(bounds.x + bounds.width).toBeGreaterThanOrEqual(r.x + r.width)
          expect(bounds.y + bounds.height).toBeGreaterThanOrEqual(r.y + r.height)
        }
      }),
    )
  })

  it('gives the overlapping area of two rects', () => {
    const a = { x: 0, y: 0, width: 100, height: 100 }
    expect(getOverlappingArea(a, { x: 50, y: 50, width: 100, height: 100 })).toBe(2500)
    expect(getOverlappingArea(a, { x: 200, y: 0, width: 10, height: 10 })).toBe(0)
  })

  it('snaps a position to the grid', () => {
    expect(snapPosition({ x: 23, y: 37 }, [10, 25])).toEqual({ x: 20, y: 25 })
  })
})

describe('node bounds', () => {
  it('holds each node, and moves by the node origin', () => {
    const nodes: NodeBase[] = [
      { id: 'a', data: {}, position: { x: 0, y: 0 }, measured: { width: 100, height: 50 } },
      { id: 'b', data: {}, position: { x: 200, y: 100 }, measured: { width: 100, height: 50 } },
    ]
    expect(getNodesBounds(nodes, { nodeOrigin: [0, 0] })).toEqual({
      x: 0,
      y: 0,
      width: 300,
      height: 150,
    })
    expect(getNodesBounds(nodes, { nodeOrigin: [0.5, 0.5] })).toEqual({
      x: -50,
      y: -25,
      width: 300,
      height: 150,
    })
  })

  it('finds the nodes in the view, fully or partly', () => {
    const lookup = new Map([
      ['in', internal('in', 10, 10)],
      ['edge', internal('edge', 450, 10)],
      ['out', internal('out', 1000, 1000)],
    ])
    const view = { x: 0, y: 0, width: 500, height: 500 }
    const ids = (partially: boolean) =>
      getNodesInside(lookup, view, [0, 0, 1], partially).map(node => node.id)
    expect(ids(true)).toEqual(['in', 'edge'])
    expect(ids(false)).toEqual(['in'])
  })
})
