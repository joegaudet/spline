import { describe, expect, it } from 'vitest'
import {
  baseScales,
  extentOf,
  panBy,
  pinchTo,
  projectPoints,
  visibleDomain,
  zoomAround,
} from '../src/layout/plot.ts'

describe('extentOf', () => {
  it('gives the smallest and the largest finite value', () => {
    expect(extentOf(new Float32Array([3, Number.NaN, -2, 8, Infinity]))).toEqual([-2, 8])
  })

  it('gives [0, 1] for no value, and a range around one value', () => {
    expect(extentOf(new Float32Array(0))).toEqual([0, 1])
    expect(extentOf(new Float32Array([5, 5]))).toEqual([4.5, 5.5])
  })
})

describe('baseScales and projectPoints', () => {
  it('maps the domains to the plot, with y up', () => {
    const { x, y } = baseScales([0, 100], [0, 50], 200, 100)
    expect(x(0)).toBe(0)
    expect(x(100)).toBe(200)
    expect(y(0)).toBe(100)
    expect(y(50)).toBe(0)
  })

  it('packs the points as plot pixels', () => {
    const { x, y } = baseScales([0, 100], [0, 50], 200, 100)
    const points = projectPoints(new Float64Array([0, 50]), new Float32Array([0, 25]), x, y)
    expect(Array.from(points)).toEqual([0, 100, 100, 50])
  })

  it('stops arrays of two lengths', () => {
    const { x, y } = baseScales([0, 1], [0, 1], 10, 10)
    expect(() => projectPoints(new Float32Array(2), new Float32Array(3), x, y)).toThrow(
      'the x and y arrays have 2 and 3 values',
    )
  })
})

describe('the viewport of a plot', () => {
  const { x, y } = baseScales([0, 100], [0, 100], 200, 200)

  it('shows the full domain at zoom 1', () => {
    expect(visibleDomain(x, { x: 0, y: 0, zoom: 1 }, 'x', 200)).toEqual([0, 100])
    expect(visibleDomain(y, { x: 0, y: 0, zoom: 1 }, 'y', 200)).toEqual([0, 100])
  })

  it('keeps the value under the pointer when it zooms', () => {
    const zoomed = zoomAround({ x: 0, y: 0, zoom: 1 }, { x: 50, y: 150 }, 2)
    expect(zoomed).toEqual({ x: -50, y: -150, zoom: 2 })
    // The pointer is on x = 25, y = 25 before and after.
    const [x0, x1] = visibleDomain(x, zoomed, 'x', 200)
    expect(x0 + ((x1 - x0) * 50) / 200).toBeCloseTo(25)
    expect(x1 - x0).toBeCloseTo(50)
    const [y0, y1] = visibleDomain(y, zoomed, 'y', 200)
    expect(y1 - y0).toBeCloseTo(50)
    expect(y0 + ((y1 - y0) * (200 - 150)) / 200).toBeCloseTo(25)
  })

  it('keeps the zoom in its limits', () => {
    expect(zoomAround({ x: 0, y: 0, zoom: 1 }, { x: 0, y: 0 }, 0.01).zoom).toBe(1)
    expect(zoomAround({ x: 0, y: 0, zoom: 1 }, { x: 0, y: 0 }, 1e6).zoom).toBe(1000)
  })

  it('pans by a distance in pixels', () => {
    expect(panBy({ x: 1, y: 2, zoom: 3 }, 10, -5)).toEqual({ x: 11, y: -3, zoom: 3 })
  })

  it('pinches: two fingers keep the points under them', () => {
    const start = { x: 0, y: 0, zoom: 1 }
    const before: [{ x: number; y: number }, { x: number; y: number }] = [
      { x: 50, y: 100 },
      { x: 150, y: 100 },
    ]
    const after: typeof before = [
      { x: 0, y: 100 },
      { x: 200, y: 100 },
    ]
    const next = pinchTo(start, before, after)
    expect(next.zoom).toBeCloseTo(2)
    // The flow point under the first finger (50, 100) is now at (0, 100).
    expect(50 * next.zoom + next.x).toBeCloseTo(0)
    expect(100 * next.zoom + next.y).toBeCloseTo(100)
  })
})
