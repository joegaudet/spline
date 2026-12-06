// Spline tests for the ported viewport math.
import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import {
  getViewportForBounds,
  pointToRendererPoint,
  rendererPointToPoint,
  type Transform,
} from '@spline-ts/core'
// Upstream does not export these from the package, so the test reads the module.
import { transformToViewport, viewportToTransform, wheelDelta } from '../src/xypanzoom/utils'

const transform = fc.tuple(
  fc.double({ min: -5000, max: 5000, noNaN: true }),
  fc.double({ min: -5000, max: 5000, noNaN: true }),
  fc.double({ min: 0.05, max: 8, noNaN: true }),
)
const point = fc.record({
  x: fc.double({ min: -1e4, max: 1e4, noNaN: true }),
  y: fc.double({ min: -1e4, max: 1e4, noNaN: true }),
})

describe('screen and flow points', () => {
  it('converts a flow point to the screen and back', () => {
    fc.assert(
      fc.property(point, transform, (p, t: Transform) => {
        const back = pointToRendererPoint(rendererPointToPoint(p, t), t)
        expect(back.x).toBeCloseTo(p.x, 6)
        expect(back.y).toBeCloseTo(p.y, 6)
      }),
    )
  })

  it('converts a viewport to a d3 transform and back', () => {
    const viewport = { x: 12, y: -40, zoom: 1.5 }
    expect(transformToViewport(viewportToTransform(viewport))).toEqual(viewport)
  })
})

describe('getViewportForBounds', () => {
  it('centres the bounds and clamps the zoom', () => {
    const bounds = { x: 0, y: 0, width: 100, height: 100 }
    expect(getViewportForBounds(bounds, 1200, 800, 0.5, 2, 0)).toEqual({ x: 500, y: 300, zoom: 2 })
  })

  // The applied paddings are whole pixels (Math.floor), so a side can be 1 pixel out.
  it('puts the bounds inside the pane to 1 pixel, and touches two sides', () => {
    const size = fc.integer({ min: 1, max: 5000 })
    fc.assert(
      fc.property(
        fc.integer({ min: -5000, max: 5000 }),
        fc.integer({ min: -5000, max: 5000 }),
        size,
        size,
        size,
        size,
        (x, y, width, height, paneWidth, paneHeight) => {
          const {
            x: tx,
            y: ty,
            zoom,
          } = getViewportForBounds({ x, y, width, height }, paneWidth, paneHeight)
          const left = x * zoom + tx
          const top = y * zoom + ty
          const right = (x + width) * zoom + tx
          const bottom = (y + height) * zoom + ty
          const tolerance = 1 + 1e-6 * Math.max(paneWidth, paneHeight)
          expect(left).toBeGreaterThanOrEqual(-tolerance)
          expect(top).toBeGreaterThanOrEqual(-tolerance)
          expect(right).toBeLessThanOrEqual(paneWidth + tolerance)
          expect(bottom).toBeLessThanOrEqual(paneHeight + tolerance)
          const fitsWidth = Math.abs(right - left - paneWidth) <= tolerance
          const fitsHeight = Math.abs(bottom - top - paneHeight) <= tolerance
          expect(fitsWidth || fitsHeight).toBe(true)
        },
      ),
    )
  })

  it('keeps a padding in pixels or in percent', () => {
    const bounds = { x: 0, y: 0, width: 100, height: 100 }
    // The padding goes on each side: 1000 - 2 * 100 = 800 pixels for 100 units.
    expect(getViewportForBounds(bounds, 1000, 1000, 0, 10, '100px').zoom).toBe(8)
    expect(getViewportForBounds(bounds, 1000, 1000, 0, 10, '10%').zoom).toBe(8)
  })
})

describe('wheelDelta', () => {
  it('scales a pixel, a line and a page delta', () => {
    const wheel = (deltaY: number, deltaMode: number) =>
      wheelDelta({ deltaY, deltaMode, ctrlKey: false } as WheelEvent)
    expect(wheel(-100, 0)).toBeCloseTo(0.2)
    expect(wheel(-4, 1)).toBeCloseTo(0.2)
    expect(wheel(-1, 2)).toBe(1)
  })
})
