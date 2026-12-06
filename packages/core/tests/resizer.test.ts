// Spline tests for the ported resizer math.
import { describe, expect, it } from 'vitest'
// Upstream does not export the XYResizer helpers from the package, so the test reads the module.
import {
  getControlDirection,
  getDimensionsAfterResize,
  getResizeDirection,
} from '../src/xyresizer/utils'

const start = { x: 0, y: 0, width: 100, height: 50, pointerX: 100, pointerY: 50, aspectRatio: 2 }
const limits = { minWidth: 10, maxWidth: 500, minHeight: 10, maxHeight: 500 }
const pointer = (x: number, y: number) => ({ x, y, xSnapped: x, ySnapped: y })

describe('getDimensionsAfterResize', () => {
  it('grows from the bottom-right corner', () => {
    const result = getDimensionsAfterResize(
      start,
      getControlDirection('bottom-right'),
      pointer(150, 80),
      limits,
      false,
      [0, 0],
    )
    expect(result).toMatchObject({ x: 0, y: 0, width: 150, height: 80 })
  })

  it('moves the node when it grows from the top-left corner', () => {
    const topLeft = { ...start, pointerX: 0, pointerY: 0 }
    const result = getDimensionsAfterResize(
      topLeft,
      getControlDirection('top-left'),
      pointer(-10, -10),
      limits,
      false,
      [0, 0],
    )
    expect(result).toMatchObject({ x: -10, y: -10, width: 110, height: 60 })
  })

  it('stops at the maximum width', () => {
    const result = getDimensionsAfterResize(
      start,
      getControlDirection('right'),
      pointer(900, 50),
      { ...limits, maxWidth: 120 },
      false,
      [0, 0],
    )
    expect(result.width).toBe(120)
  })

  it('keeps the aspect ratio', () => {
    const result = getDimensionsAfterResize(
      start,
      getControlDirection('right'),
      pointer(150, 50),
      limits,
      true,
      [0, 0],
    )
    expect(result).toMatchObject({ width: 150, height: 75 })
  })
})

describe('getResizeDirection', () => {
  it('gives the sign of the change on each axis', () => {
    const params = { prevWidth: 100, prevHeight: 50, affectsX: false, affectsY: false }
    expect(getResizeDirection({ ...params, width: 120, height: 40 })).toEqual([1, -1])
    expect(getResizeDirection({ ...params, width: 120, height: 40, affectsX: true })).toEqual([
      -1, -1,
    ])
  })
})
