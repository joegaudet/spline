import { describe, expect, it } from 'vitest'
import {
  countOf,
  polylineSegments,
  resolveColors,
  resolveSizes,
  tessellateCurves,
  toBoxArray,
  toLineArray,
} from '../src/index.ts'

describe('countOf', () => {
  it('gives the number of items of a packed array', () => {
    expect(countOf(new Float32Array(8), 4, 'boxes')).toBe(2)
    expect(countOf(new Float32Array(0), 4, 'boxes')).toBe(0)
  })

  it('stops an array with a part of an item', () => {
    expect(() => countOf(new Float32Array(7), 4, 'boxes')).toThrow(
      'boxes: the length 7 is not a multiple of 4',
    )
  })
})

describe('toBoxArray and toLineArray', () => {
  it('packs rectangles as x, y, w, h', () => {
    expect(
      Array.from(
        toBoxArray([
          { x: 1, y: 2, width: 3, height: 4 },
          { x: 5, y: 6, width: 7, height: 8 },
        ]),
      ),
    ).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })

  it('packs segments as x1, y1, x2, y2', () => {
    expect(Array.from(toLineArray([{ x1: 0, y1: 1, x2: 2, y2: 3 }]))).toEqual([0, 1, 2, 3])
  })
})

describe('resolveColors', () => {
  it('gives one color for all the items when there is no array', () => {
    expect(resolveColors(undefined, 3, [1, 0, 0, 1])).toEqual({ constant: [1, 0, 0, 1] })
    expect(resolveColors([0, 1, 0, 0.5], 3, [1, 0, 0, 1])).toEqual({ constant: [0, 1, 0, 0.5] })
  })

  it('gives the array when it has 4 floats for each item', () => {
    const colors = new Float32Array(8)
    expect(resolveColors(colors, 2, [0, 0, 0, 1])).toEqual({ perItem: colors })
  })

  it('stops an array with the wrong length', () => {
    expect(() => resolveColors(new Float32Array(4), 2, [0, 0, 0, 1])).toThrow(
      'colors: 4 floats for 2 items; give 4 floats (r, g, b, a) for each item',
    )
  })
})

describe('resolveSizes', () => {
  it('gives one size, or an array with one size for each item', () => {
    expect(resolveSizes(undefined, 2, 5)).toEqual({ constant: 5 })
    expect(resolveSizes(3, 2, 5)).toEqual({ constant: 3 })
    const sizes = new Float32Array([1, 2])
    expect(resolveSizes(sizes, 2, 5)).toEqual({ perItem: sizes })
    expect(() => resolveSizes(new Float32Array(3), 2, 5)).toThrow('sizes: 3 values for 2 items')
  })
})

describe('tessellateCurves', () => {
  it('splits each line into segments of a horizontal bezier curve', () => {
    const lines = new Float32Array([0, 0, 100, 50])
    const { segments, colors } = tessellateCurves(lines, 8)
    expect(colors).toBeNull()
    expect(segments).toHaveLength(8 * 4)
    // The curve starts and ends at the ends of the line.
    expect([segments[0], segments[1]]).toEqual([0, 0])
    expect([segments[segments.length - 2], segments[segments.length - 1]]).toEqual([100, 50])
    // The segments join: the end of one is the start of the next.
    for (let i = 1; i < 8; i++) {
      expect(segments[i * 4]).toBe(segments[i * 4 - 2])
      expect(segments[i * 4 + 1]).toBe(segments[i * 4 - 1])
    }
    // The middle point of a symmetric curve is the middle of the line.
    expect(segments[4 * 4]).toBeCloseTo(50)
    expect(segments[4 * 4 + 1]).toBeCloseTo(25)
    // The curve leaves the start horizontally: the first segment is flatter than the line.
    const slope = (segments[3]! - segments[1]!) / (segments[2]! - segments[0]!)
    expect(Math.abs(slope)).toBeLessThan(0.5)
  })

  it('keeps a straight line when segments is 1', () => {
    const { segments } = tessellateCurves(new Float32Array([1, 2, 3, 4]), 1)
    expect(Array.from(segments)).toEqual([1, 2, 3, 4])
  })

  it('repeats a per-line color for each segment', () => {
    const colors = new Float32Array([1, 0, 0, 1, 0, 0, 1, 1])
    const out = tessellateCurves(new Float32Array([0, 0, 1, 1, 0, 0, 2, 2]), 2, colors)
    expect(out.segments).toHaveLength(16)
    expect(Array.from(out.colors!)).toEqual([1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 1])
  })
})

describe('polylineSegments', () => {
  it('joins each point to the next one', () => {
    const points = new Float32Array([0, 0, 1, 1, 2, 0])
    expect(Array.from(polylineSegments(points))).toEqual([0, 0, 1, 1, 1, 1, 2, 0])
  })

  it('leaves a gap at a point that is not finite', () => {
    const points = new Float32Array([0, 0, 1, Number.NaN, 2, 0, 3, 3])
    expect(Array.from(polylineSegments(points))).toEqual([2, 0, 3, 3])
  })

  it('gives no segment for less than 2 points', () => {
    expect(polylineSegments(new Float32Array([1, 1]))).toHaveLength(0)
  })
})
