// Spline tests for the ported edge paths. They give the upstream math a known result.
import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import {
  Position,
  getBezierPath,
  getSmoothStepPath,
  getStraightPath,
  type GetBezierPathParams,
} from '@spline-ts/core'

/** The numbers of an SVG path, in order. */
const numbers = (path: string) => (path.match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g) ?? []).map(Number)

/** The point of a cubic Bezier curve at t. */
const cubic = (t: number, p: number[][]) => {
  const u = 1 - t
  const w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]
  return [0, 1].map(axis => w.reduce((sum, weight, i) => sum + weight * p[i]![axis]!, 0))
}

describe('getStraightPath', () => {
  it('goes from the source to the target, with the label at the middle', () => {
    const [path, labelX, labelY, offsetX, offsetY] = getStraightPath({
      sourceX: 0,
      sourceY: 20,
      targetX: 150,
      targetY: 100,
    })
    expect(numbers(path)).toEqual([0, 20, 150, 100])
    expect([labelX, labelY, offsetX, offsetY]).toEqual([75, 60, 75, 40])
  })
})

describe('getBezierPath', () => {
  it('puts the controls at half the distance, and the label on the curve at t = 0.5', () => {
    const [path, labelX, labelY] = getBezierPath({
      sourceX: 0,
      sourceY: 20,
      sourcePosition: Position.Right,
      targetX: 150,
      targetY: 100,
      targetPosition: Position.Left,
    })
    expect(numbers(path)).toEqual([0, 20, 75, 20, 75, 100, 150, 100])
    expect([labelX, labelY]).toEqual([75, 60])
  })

  it('puts the label on the curve for each pair of handle positions', () => {
    const positions = [Position.Top, Position.Right, Position.Bottom, Position.Left]
    const coordinate = fc.integer({ min: -2000, max: 2000 })
    fc.assert(
      fc.property(
        coordinate,
        coordinate,
        coordinate,
        coordinate,
        fc.constantFrom(...positions),
        fc.constantFrom(...positions),
        (sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition) => {
          const params: GetBezierPathParams = {
            sourceX,
            sourceY,
            sourcePosition,
            targetX,
            targetY,
            targetPosition,
          }
          const [path, labelX, labelY] = getBezierPath(params)
          const n = numbers(path)
          expect(n).toHaveLength(8)
          expect([n[0], n[1]]).toEqual([sourceX, sourceY])
          expect([n[6], n[7]]).toEqual([targetX, targetY])
          const [x, y] = cubic(0.5, [n.slice(0, 2), n.slice(2, 4), n.slice(4, 6), n.slice(6, 8)])
          expect(labelX).toBeCloseTo(x!, 6)
          expect(labelY).toBeCloseTo(y!, 6)
        },
      ),
    )
  })
})

describe('getSmoothStepPath', () => {
  it('draws only horizontal and vertical segments when the radius is 0', () => {
    const coordinate = fc.integer({ min: -1000, max: 1000 })
    const positions = [Position.Top, Position.Right, Position.Bottom, Position.Left]
    fc.assert(
      fc.property(
        coordinate,
        coordinate,
        coordinate,
        coordinate,
        fc.constantFrom(...positions),
        fc.constantFrom(...positions),
        (sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition) => {
          const [path] = getSmoothStepPath({
            sourceX,
            sourceY,
            sourcePosition,
            targetX,
            targetY,
            targetPosition,
            borderRadius: 0,
          })
          const n = numbers(path)
          const points = Array.from({ length: n.length / 2 }, (_, i) => [n[2 * i]!, n[2 * i + 1]!])
          expect(points[0]).toEqual([sourceX, sourceY])
          expect(points.at(-1)).toEqual([targetX, targetY])
          for (let i = 1; i < points.length; i++) {
            const [a, b] = [points[i - 1]!, points[i]!]
            expect(a[0] === b[0] || a[1] === b[1]).toBe(true)
          }
        },
      ),
    )
  })

  it('leaves the source in the direction of its handle, after the offset', () => {
    const [path] = getSmoothStepPath({
      sourceX: 0,
      sourceY: 0,
      sourcePosition: Position.Right,
      targetX: 200,
      targetY: 100,
      targetPosition: Position.Left,
      borderRadius: 0,
    })
    const n = numbers(path)
    // The first segment is horizontal, to the right.
    expect(n[3]).toBe(0)
    expect(n[2]).toBeGreaterThan(0)
  })
})
