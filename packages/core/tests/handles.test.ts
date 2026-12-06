// Spline tests for the ported handle math.
import { describe, expect, it } from 'vitest'
import {
  Position,
  getHandlePosition,
  type HandleBounds,
  type InternalNodeBase,
} from '@spline-ts/core'
// Upstream does not export the XYHandle helpers from the package, so the test reads the module.
import { getClosestHandle } from '../src/xyhandle/utils'

const handle = (
  nodeId: string,
  type: 'source' | 'target',
  position: Position,
  x: number,
  y: number,
): HandleBounds => ({
  id: `${nodeId}-${type}`,
  nodeId,
  type,
  position,
  x,
  y,
  width: 10,
  height: 10,
})

const node = (id: string, x: number, y: number): InternalNodeBase => ({
  id,
  data: {},
  position: { x, y },
  measured: { width: 100, height: 40 },
  internals: {
    positionAbsolute: { x, y },
    z: 0,
    isParent: false,
    userNode: { id, data: {}, position: { x, y } },
    handleBounds: {
      source: [handle(id, 'source', Position.Right, 95, 15)],
      target: [handle(id, 'target', Position.Left, -5, 15)],
    },
  },
})

describe('getHandlePosition', () => {
  it('gives the point on the side of the handle, or its centre', () => {
    const a = node('a', 100, 200)
    const source = a.internals.handleBounds!.source![0]!
    expect(getHandlePosition(a, source, Position.Right)).toEqual({ x: 205, y: 220 })
    expect(getHandlePosition(a, source, Position.Right, true)).toEqual({ x: 200, y: 220 })
  })

  it('uses the node box when there is no handle', () => {
    expect(getHandlePosition(node('a', 0, 0), null, Position.Bottom)).toEqual({ x: 50, y: 40 })
  })
})

describe('getClosestHandle', () => {
  const lookup = new Map([
    ['a', node('a', 0, 0)],
    ['b', node('b', 300, 0)],
  ])

  it('finds the nearest handle in the radius, but not the start handle', () => {
    const found = getClosestHandle({ x: 298, y: 20 }, 20, lookup, {
      nodeId: 'a',
      type: 'source',
      id: 'a-source',
    })
    expect(found?.id).toBe('b-target')
  })

  it('finds nothing outside the radius', () => {
    const found = getClosestHandle({ x: 200, y: 200 }, 20, lookup, {
      nodeId: 'a',
      type: 'source',
      id: 'a-source',
    })
    expect(found).toBeNull()
  })
})
